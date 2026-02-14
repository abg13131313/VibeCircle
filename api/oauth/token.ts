/**
 * OAuth Token Exchange API
 * Week 4: Handle OAuth token exchange for social platforms
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';

interface TokenRequest {
  platform: string;
  code: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { platform, code }: TokenRequest = req.body;

    if (!platform || !code) {
      return res.status(400).json({ error: 'Platform and code are required' });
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
        return res.status(400).json({ error: `Unsupported platform: ${platform}` });
    }

    return res.status(200).json(tokenData);
  } catch (error: any) {
    console.error('❌ Token exchange error:', error);
    return res.status(500).json({
      error: 'Token exchange failed',
      message: error.message,
    });
  }
}

async function exchangeFacebookToken(code: string) {
  const params = new URLSearchParams({
    client_id: process.env.VITE_FACEBOOK_APP_ID || '',
    client_secret: process.env.VITE_FACEBOOK_APP_SECRET || '',
    redirect_uri: process.env.VITE_FACEBOOK_REDIRECT_URI || '',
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
    client_id: process.env.VITE_LINKEDIN_CLIENT_ID || '',
    client_secret: process.env.VITE_LINKEDIN_CLIENT_SECRET || '',
    redirect_uri: process.env.VITE_LINKEDIN_REDIRECT_URI || '',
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
  const clientId = process.env.VITE_TWITTER_CLIENT_ID || '';
  const clientSecret = process.env.VITE_TWITTER_CLIENT_SECRET || '';
  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  const params = new URLSearchParams({
    code,
    grant_type: 'authorization_code',
    client_id: clientId,
    redirect_uri: process.env.VITE_TWITTER_REDIRECT_URI || '',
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
    client_id: process.env.VITE_GOOGLE_CLIENT_ID || '',
    client_secret: process.env.VITE_GOOGLE_CLIENT_SECRET || '',
    redirect_uri: process.env.VITE_GOOGLE_REDIRECT_URI || '',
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
