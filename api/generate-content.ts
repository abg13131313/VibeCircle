/**
 * Secure backend endpoint for platform content generation.
 * The Gemini API key lives ONLY here — never exposed to the browser.
 *
 * Accepts: { prompt, systemInstruction, model?, responseMimeType? }
 * Returns: { text: string }
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from '@google/genai';

interface GenerateContentRequest {
  prompt: string;
  systemInstruction: string;
  model?: string;
  responseMimeType?: string;
}

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

function getAllowedOrigin(req: VercelRequest): string {
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);
  const requestOrigin = req.headers.origin || '';

  if (allowedOrigins.length > 0 && allowedOrigins.includes(requestOrigin)) {
    return requestOrigin;
  }
  if (
    process.env.NODE_ENV !== 'production' &&
    requestOrigin.startsWith('http://localhost')
  ) {
    return requestOrigin;
  }
  return '';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS
  const origin = getAllowedOrigin(req);
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('[generate-content] GEMINI_API_KEY not configured');
    return res.status(500).json({ error: 'Server configuration error' });
  }

  const {
    prompt,
    systemInstruction,
    model = 'gemini-2.0-flash',
    responseMimeType = 'application/json',
  } = (req.body || {}) as GenerateContentRequest;

  if (!prompt || !systemInstruction) {
    return res
      .status(400)
      .json({ error: 'Missing required fields: prompt, systemInstruction' });
  }

  const ai = new GoogleGenAI({ apiKey });

  // Two quick attempts before returning 429 to the frontend.
  // The frontend withRetry handles longer back-off (avoids Vercel 60s timeout).
  let lastError: any;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      console.log(
        `[generate-content] Calling Gemini model=${model} attempt=${attempt + 1}`
      );
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType,
          systemInstruction,
        },
      });

      return res.status(200).json({ text: response.text || '' });
    } catch (error: any) {
      lastError = error;
      const status = error?.status ?? 0;
      const msg = (error?.message || '').toLowerCase();
      const is429 =
        status === 429 ||
        msg.includes('429') ||
        msg.includes('quota') ||
        msg.includes('resource_exhausted');

      if (is429 && attempt === 0) {
        console.warn('[generate-content] Rate limited — retrying in 5s...');
        await sleep(5000);
        continue;
      }
      break;
    }
  }

  // Propagate rate-limit or generic error to frontend
  const errMsg = (lastError?.message || '').toLowerCase();
  const is429 =
    (lastError?.status === 429) ||
    errMsg.includes('429') ||
    errMsg.includes('quota') ||
    errMsg.includes('resource_exhausted');

  if (is429) {
    return res.status(429).json({
      error: 'API rate limited. Please wait a moment before retrying.',
      retryAfter: 30,
    });
  }

  console.error('[generate-content] Error:', lastError?.message);
  return res.status(500).json({ error: 'Content generation failed. Please try again.' });
}
