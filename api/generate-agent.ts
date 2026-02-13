/**
 * Serverless API endpoint for secure AI generation
 * Keeps Gemini API key on server-side only
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from "@google/genai";

// Type for request body
interface GenerateAgentRequest {
  agentId: string;
  state: any;
  sessionId?: string;
}

// Helper to extract JSON from AI response
const extractJSON = (text: string): any => {
  try {
    return JSON.parse(text);
  } catch (e) {
    const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
    if (codeBlockMatch) {
      try {
        return JSON.parse(codeBlockMatch[1].trim());
      } catch (e2) {
        console.error('JSON extraction failed');
      }
    }

    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      const jsonStr = text.substring(firstBrace, lastBrace + 1);
      try {
        return JSON.parse(jsonStr);
      } catch (e2) {
        const fixed = jsonStr
          .replace(/,(\s*[}\]])/g, '$1')
          .replace(/[\u0000-\u001F\u007F-\u009F]/g, '')
          .replace(/\n/g, '\\n')
          .replace(/\r/g, '\\r')
          .replace(/\t/g, '\\t');
        try {
          return JSON.parse(fixed);
        } catch (e3) {
          console.error('All JSON parsing attempts failed');
        }
      }
    }
    throw new Error('No valid JSON found in response');
  }
};

// Main handler
export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { agentId, state, sessionId } = req.body as GenerateAgentRequest;

    if (!agentId || !state) {
      return res.status(400).json({ error: 'Missing required fields: agentId, state' });
    }

    // Get API key from environment (server-side only)
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('❌ GEMINI_API_KEY not configured');
      return res.status(500).json({ error: 'API key not configured' });
    }

    console.log(`🤖 Running agent: ${agentId}`);

    // Initialize Gemini AI (server-side only)
    const ai = new GoogleGenAI({ apiKey });
    const model = ai.getGenerativeModel({
      model: 'gemini-2.0-flash-exp',
      generationConfig: {
        temperature: 0.9,
        topP: 0.95,
        maxOutputTokens: 8192,
      }
    });

    // Import agent prompts dynamically
    // Note: This is a simplified version - you'll need to import actual prompts
    const prompt = await generatePromptForAgent(agentId, state);

    // Generate content with retry logic
    let result;
    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
      try {
        const response = await model.generateContent(prompt);
        result = extractJSON(response.response.text());
        break;
      } catch (error: any) {
        attempts++;
        if (error.status === 429 && attempts < maxAttempts) {
          // Rate limit - wait and retry
          const delay = Math.pow(2, attempts) * 1000;
          console.log(`⏳ Rate limited, retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        } else {
          throw error;
        }
      }
    }

    console.log(`✅ Agent ${agentId} completed`);

    return res.status(200).json({
      success: true,
      agentId,
      result
    });

  } catch (error: any) {
    console.error('❌ Generation error:', error);
    return res.status(500).json({
      error: error.message || 'Generation failed',
      agentId: req.body?.agentId
    });
  }
}

// Helper to generate prompts (placeholder - needs actual implementation)
async function generatePromptForAgent(agentId: string, state: any): Promise<string> {
  // This will be populated with actual agent prompts
  // For now, returning a basic prompt structure
  return `You are agent ${agentId}. Analyze the following state and provide insights: ${JSON.stringify(state).slice(0, 1000)}`;
}
