/**
 * OAuth Token Refresh API
 * Handles token refresh for social platforms
 *
 * Security fixes:
 * - Added CORS origin restriction
 * - Fixed env var naming (removed VITE_ prefix for server-side secrets)
 * - Stopped leaking internal error details to client
 * - Added platform whitelist validation
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';

interface RefreshRequest {
  platform: string;
  refresh_token: string;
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
    const { platform, refresh_token }: RefreshRequest = req.body;

    if (!platform || !refresh_token) {
      return res.status(400).json({ error: 'Platform and refresh_token are required' });
    }

    if (!SUPPORTED_PLATFORMS.has(platform)) {
      return res.status(400).json({ error: 'Unsupported platform' });
    }

    let tokenData;

    switch (platform) {
      case 'instagram':
      case 'facebook':
        tokenData = await refreshFacebookToken(refresh_token);
        break;
      case 'linkedin':
        tokenData = await refreshLinkedInToken(refresh_token);
        break;
      case 'twitter':
        tokenData = await refreshTwitterToken(refresh_token);
        break;
      case 'youtube':
        tokenData = await refreshGoogleToken(refresh_token);
        break;
      default:
        return res.status(400).json({ error: 'Unsupported platform' });
    }

    return res.status(200).json(tokenData);
  } catch (error: any) {
    console.error('Token refresh error:', error.message);
    return res.status(500).json({
      error: 'Token refresh failed. Please try again.',
    });
  }
}

async function refreshFacebookToken(refreshToken: string) {
  const params = new URLSearchParams({
    grant_type: 'fb_exchange_token',
    client_id: process.env.FACEBOOK_APP_ID || process.env.VITE_FACEBOOK_APP_ID || '',
    client_secret: process.env.FACEBOOK_APP_SECRET || '',
    fb_exchange_token: refreshToken,
  });

  const response = await fetch(
    `https://graph.facebook.com/v18.0/oauth/access_token?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error('Facebook token refresh failed');
  }

  return await response.json();
}

async function refreshLinkedInToken(refreshToken: string) {
  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: process.env.LINKEDIN_CLIENT_ID || process.env.VITE_LINKEDIN_CLIENT_ID || '',
    client_secret: process.env.LINKEDIN_CLIENT_SECRET || '',
  });

  const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  if (!response.ok) {
    throw new Error('LinkedIn token refresh failed');
  }

  return await response.json();
}

async function refreshTwitterToken(refreshToken: string) {
  const clientId = process.env.TWITTER_CLIENT_ID || process.env.VITE_TWITTER_CLIENT_ID || '';
  const clientSecret = process.env.TWITTER_CLIENT_SECRET || '';
  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  const params = new URLSearchParams({
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
    client_id: clientId,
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
    throw new Error('Twitter token refresh failed');
  }

  return await response.json();
}

async function refreshGoogleToken(refreshToken: string) {
  const params = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || '',
    client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
    grant_type: 'refresh_token',
  });

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  if (!response.ok) {
    throw new Error('Google token refresh failed');
  }

  return await response.json();
}
