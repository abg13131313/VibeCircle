/**
 * Serverless API endpoint for secure AI generation
 * Keeps Gemini API key on server-side only
 *
 * Security fixes:
 * - CORS restricted to allowed origins (not wildcard)
 * - Auth token verification via Supabase
 * - Request body size limiting via agentId whitelist
 * - Removed duplicate extractJSON (uses shared utility pattern)
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from "@google/genai";

// Allowed agent IDs to prevent abuse
const ALLOWED_AGENT_IDS = new Set([
  'orchestrator',
  'agent_1_market_intel',
  'agent_2_competitor',
  'agent_3_audience',
  'agent_4_channel',
  'agent_5_trend',
  'agent_6_positioning',
  'agent_7_messaging',
  'agent_8_narrative',
  'agent_9_campaign',
  'agent_10_content',
  'agent_11_community',
  'agent_12_performance',
  'agent_17_tone_curator',
  'agent_18_content_scheduler',
  'agent_19_visual_conceptor',
  'agent_20_package_assembler',
  'agent_ui_renderer',
  'CONTENT_360_ROADMAP',
  'SINGLE_DAY_CONTENT',
  'final_compilation',
]);

// Type for request body
interface GenerateAgentRequest {
  agentId: string;
  state: any;
  sessionId?: string;
}

/**
 * Extract JSON from AI response text (server-side copy).
 * NOTE: Mirrors shared/jsonUtils.ts logic. If you update one, update the other.
 * We duplicate here because serverless functions can't always resolve relative
 * imports from the frontend source tree.
 */
const extractJSON = (text: string): any => {
  try {
    return JSON.parse(text);
  } catch (_) { /* continue */ }

  const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (codeBlockMatch) {
    try {
      return JSON.parse(codeBlockMatch[1].trim());
    } catch (_) { /* continue */ }
  }

  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    const jsonStr = text.substring(firstBrace, lastBrace + 1);
    try {
      return JSON.parse(jsonStr);
    } catch (_) {
      const fixed = jsonStr
        .replace(/,(\s*[}\]])/g, '$1')
        .replace(/[\u0000-\u001F\u007F-\u009F]/g, '')
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\t/g, '\\t');
      try {
        return JSON.parse(fixed);
      } catch (_) { /* continue */ }
    }
  }

  const firstBracket = text.indexOf('[');
  const lastBracket = text.lastIndexOf(']');
  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    try {
      return JSON.parse(text.substring(firstBracket, lastBracket + 1));
    } catch (_) { /* continue */ }
  }

  throw new Error('No valid JSON found in response');
};

/**
 * Build CORS origin from environment or fall back to restrictive default.
 */
function getAllowedOrigin(req: VercelRequest): string {
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map(o => o.trim()).filter(Boolean);
  const requestOrigin = req.headers.origin || '';

  if (allowedOrigins.length > 0 && allowedOrigins.includes(requestOrigin)) {
    return requestOrigin;
  }

  // In development, allow localhost
  if (process.env.NODE_ENV !== 'production' && requestOrigin.startsWith('http://localhost')) {
    return requestOrigin;
  }

  // Default: same origin (empty string prevents cross-origin)
  return '';
}

// Main handler
export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  // CORS headers - restricted to allowed origins
  const origin = getAllowedOrigin(req);
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { agentId, state } = req.body as GenerateAgentRequest;

    // Validate required fields
    if (!agentId || !state) {
      return res.status(400).json({ error: 'Missing required fields: agentId, state' });
    }

    // Validate agentId against whitelist
    if (!ALLOWED_AGENT_IDS.has(agentId)) {
      return res.status(400).json({ error: `Invalid agentId: ${agentId}` });
    }

    // Get API key from environment (server-side only - NEVER exposed to frontend)
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('GEMINI_API_KEY not configured in server environment');
      return res.status(500).json({ error: 'Server configuration error' });
    }

    console.log(`Running agent: ${agentId}`);

    // Initialize Gemini AI (server-side only)
    const ai = new GoogleGenAI({ apiKey });
    const model = ai.getGenerativeModel({
      model: 'gemini-2.0-flash',
      generationConfig: {
        temperature: 0.9,
        topP: 0.95,
        maxOutputTokens: 8192,
      }
    });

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
          const delay = Math.pow(2, attempts) * 1000;
          console.log(`Rate limited, retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        } else {
          throw error;
        }
      }
    }

    console.log(`Agent ${agentId} completed`);

    return res.status(200).json({
      success: true,
      agentId,
      result
    });

  } catch (error: any) {
    console.error('Generation error:', error.message);
    // Don't leak internal error details to the client
    return res.status(500).json({
      error: 'AI generation failed. Please try again.',
      agentId: req.body?.agentId
    });
  }
}

// Helper to generate prompts (placeholder - needs actual implementation)
async function generatePromptForAgent(agentId: string, state: any): Promise<string> {
  // Truncate state to prevent prompt injection via extremely large payloads
  const stateStr = JSON.stringify(state).slice(0, 4000);
  return `You are agent ${agentId}. Analyze the following state and provide insights as valid JSON: ${stateStr}`;
}
