/**
 * OAuth Token Exchange API
 * Handles OAuth token exchange for social platforms
 *
 * Security fixes:
 * - Added CORS origin restriction
 * - Fixed env var naming (removed VITE_ prefix for server-side secrets)
 * - Stopped leaking internal error details to client
 * - Added platform whitelist validation
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';

interface TokenRequest {
  platform: string;
  code: string;
}

const SUPPORTED_PLATFORMS = new Set(['instagram', 'facebook', 'linkedin', 'twitter', 'youtube']);

function getAllowedOrigin(req: VercelRequest): string {
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map(o => o.trim()).filter(Boolean);
  const requestOrigin = req.headers.origin || '';

  if (allowedOrigins.length > 0 && allowedOrigins.includes(requestOrigin)) {
    return requestOrigin;
  }
  if (process.env.NODE_ENV !== 'production' && requestOrigin.startsWith('http://localhost')) {
    return requestOrigin;
  }
  return '';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const origin = getAllowedOrigin(req);
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { platform, code }: TokenRequest = req.body;

    if (!platform || !code) {
      return res.status(400).json({ error: 'Platform and code are required' });
    }

    if (!SUPPORTED_PLATFORMS.has(platform)) {
      return res.status(400).json({ error: 'Unsupported platform' });
    }

    let tokenData;

    switch (platform) {
      case 'instagram':
      case 'facebook':
        tokenData = await exchangeFacebookToken(code);
        break;
      case 'linkedin':
        tokenData = await exchangeLinkedInToken(code);
        break;
      case 'twitter':
        tokenData = await exchangeTwitterToken(code);
        break;
      case 'youtube':
        tokenData = await exchangeGoogleToken(code);
        break;
      default:
        return res.status(400).json({ error: 'Unsupported platform' });
    }

    return res.status(200).json(tokenData);
  } catch (error: any) {
    console.error('Token exchange error:', error.message);
    // Don't leak internal error details to client
    return res.status(500).json({
      error: 'Token exchange failed. Please try again.',
    });
  }
}

// Server-side env vars use non-VITE_ prefix to prevent frontend exposure
async function exchangeFacebookToken(code: string) {
  const params = new URLSearchParams({
    client_id: process.env.FACEBOOK_APP_ID || process.env.VITE_FACEBOOK_APP_ID || '',
    client_secret: process.env.FACEBOOK_APP_SECRET || '',
    redirect_uri: process.env.FACEBOOK_REDIRECT_URI || process.env.VITE_FACEBOOK_REDIRECT_URI || '',
    code,
  });

  const response = await fetch(
    `https://graph.facebook.com/v18.0/oauth/access_token?${params.toString()}`
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Facebook token exchange failed');
  }

  return await response.json();
}

async function exchangeLinkedInToken(code: string) {
  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    client_id: process.env.LINKEDIN_CLIENT_ID || process.env.VITE_LINKEDIN_CLIENT_ID || '',
    client_secret: process.env.LINKEDIN_CLIENT_SECRET || '',
    redirect_uri: process.env.LINKEDIN_REDIRECT_URI || process.env.VITE_LINKEDIN_REDIRECT_URI || '',
  });

  const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error_description || 'LinkedIn token exchange failed');
  }

  return await response.json();
}

async function exchangeTwitterToken(code: string) {
  const clientId = process.env.TWITTER_CLIENT_ID || process.env.VITE_TWITTER_CLIENT_ID || '';
  const clientSecret = process.env.TWITTER_CLIENT_SECRET || '';
  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  const params = new URLSearchParams({
    code,
    grant_type: 'authorization_code',
    client_id: clientId,
    redirect_uri: process.env.TWITTER_REDIRECT_URI || process.env.VITE_TWITTER_REDIRECT_URI || '',
    code_verifier: 'challenge',
  });

  const response = await fetch('https://api.twitter.com/2/oauth2/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error_description || 'Twitter token exchange failed');
  }

  return await response.json();
}

async function exchangeGoogleToken(code: string) {
  const params = new URLSearchParams({
    code,
    client_id: process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || '',
    client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirect_uri: process.env.GOOGLE_REDIRECT_URI || process.env.VITE_GOOGLE_REDIRECT_URI || '',
    grant_type: 'authorization_code',
  });

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error_description || 'Google token exchange failed');
  }

  return await response.json();
}
