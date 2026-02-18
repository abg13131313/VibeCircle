/**
 * Secure Website Scraping API
 * Replaces public CORS proxies with own server-side scraping
 *
 * Security fixes:
 * - SSRF protection: blocks private/internal IPs and localhost
 * - CORS restricted to allowed origins (not wildcard)
 * - Proper error status codes (not 200 for errors)
 * - URL validation with protocol enforcement
 * - Request timeout protection
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { URL } from 'url';

export interface ScrapedData {
  success: boolean;
  url: string;
  metadata: {
    title?: string;
    description?: string;
    keywords?: string[];
    og_title?: string;
    og_description?: string;
    og_image?: string;
  };
  content: {
    headings: {
      h1: string[];
      h2: string[];
      h3: string[];
    };
    paragraphs: string[];
    links: {
      internal: string[];
      external: string[];
    };
  };
  structure: {
    hasNav: boolean;
    hasFooter: boolean;
    hasBlog: boolean;
    hasProducts: boolean;
    hasPricing: boolean;
    hasAbout: boolean;
    hasContact: boolean;
  };
  extracted_info: {
    product_features: string[];
    value_propositions: string[];
    target_audience_hints: string[];
    company_mission?: string;
    unique_selling_points: string[];
  };
  error?: string;
}

/**
 * Check if a hostname resolves to a private/internal IP range (SSRF protection)
 */
function isPrivateOrReservedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();

  // Block localhost variants
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.local')
  ) {
    return true;
  }

  // Block private IP ranges
  const privateRanges = [
    /^10\./,              // 10.0.0.0/8
    /^172\.(1[6-9]|2\d|3[01])\./, // 172.16.0.0/12
    /^192\.168\./,        // 192.168.0.0/16
    /^169\.254\./,        // Link-local
    /^fc[0-9a-f]{2}:/i,   // IPv6 unique local
    /^fe80:/i,            // IPv6 link-local
  ];

  return privateRanges.some(range => range.test(lower));
}

/**
 * Build CORS origin from environment or fall back to restrictive default.
 */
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

/**
 * Parse HTML content (server-side)
 */
function parseHTML(html: string): ScrapedData['content'] & ScrapedData['metadata'] & ScrapedData['structure'] {
  const extractMetaTag = (name: string): string | undefined => {
    const regex = new RegExp(`<meta\\s+(?:[^>]*?\\s)?name=["']${name}["']\\s+(?:[^>]*?\\s)?content=["']([^"']+)["']`, 'i');
    const altRegex = new RegExp(`<meta\\s+(?:[^>]*?\\s)?content=["']([^"']+)["']\\s+(?:[^>]*?\\s)?name=["']${name}["']`, 'i');
    return html.match(regex)?.[1] || html.match(altRegex)?.[1];
  };

  const extractOGTag = (property: string): string | undefined => {
    const regex = new RegExp(`<meta\\s+(?:[^>]*?\\s)?property=["']og:${property}["']\\s+(?:[^>]*?\\s)?content=["']([^"']+)["']`, 'i');
    const altRegex = new RegExp(`<meta\\s+(?:[^>]*?\\s)?content=["']([^"']+)["']\\s+(?:[^>]*?\\s)?property=["']og:${property}["']`, 'i');
    return html.match(regex)?.[1] || html.match(altRegex)?.[1];
  };

  const extractTitle = (): string | undefined => {
    const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    return match?.[1]?.trim();
  };

  const extractHeadings = (tag: string): string[] => {
    const regex = new RegExp(`<${tag}[^>]*>([^<]+)<\/${tag}>`, 'gi');
    const matches = Array.from(html.matchAll(regex));
    return matches.map(m => m[1].trim()).filter(Boolean).slice(0, 20);
  };

  const metadata = {
    title: extractTitle(),
    description: extractMetaTag('description'),
    keywords: extractMetaTag('keywords')?.split(',').map(k => k.trim()),
    og_title: extractOGTag('title'),
    og_description: extractOGTag('description'),
    og_image: extractOGTag('image')
  };

  const content = {
    headings: {
      h1: extractHeadings('h1'),
      h2: extractHeadings('h2'),
      h3: extractHeadings('h3')
    },
    paragraphs: extractHeadings('p').filter(p => p.length > 30 && p.length < 500).slice(0, 15),
    links: {
      internal: [] as string[],
      external: [] as string[]
    }
  };

  const lowerHtml = html.toLowerCase();
  const structure = {
    hasNav: lowerHtml.includes('<nav') || lowerHtml.includes('navigation'),
    hasFooter: lowerHtml.includes('<footer'),
    hasBlog: lowerHtml.includes('blog'),
    hasProducts: lowerHtml.includes('product'),
    hasPricing: lowerHtml.includes('pricing') || lowerHtml.includes('plans'),
    hasAbout: lowerHtml.includes('about'),
    hasContact: lowerHtml.includes('contact')
  };

  return { ...metadata, ...content, ...structure };
}

/**
 * Extract intelligent insights from content
 */
function extractInsights(parsed: any): ScrapedData['extracted_info'] {
  const product_features: string[] = [];
  const featureKeywords = ['feature', 'capability', 'benefit', 'functionality', 'solution'];

  (parsed.headings?.h2 || []).forEach((h2: string) => {
    if (featureKeywords.some(kw => h2.toLowerCase().includes(kw))) {
      product_features.push(h2);
    }
  });

  const value_propositions: string[] = [];
  const valueKeywords = ['help', 'save', 'improve', 'increase', 'reduce', 'boost'];

  (parsed.paragraphs || []).forEach((para: string) => {
    if (valueKeywords.some(kw => para.toLowerCase().includes(kw))) {
      value_propositions.push(para.slice(0, 150));
    }
  });

  const target_audience_hints: string[] = [];
  const audienceKeywords = ['for', 'ideal for', 'designed for', 'built for'];

  (parsed.paragraphs || []).forEach((para: string) => {
    audienceKeywords.forEach(kw => {
      if (para.toLowerCase().includes(kw)) {
        target_audience_hints.push(para.slice(0, 100));
      }
    });
  });

  const unique_selling_points: string[] = [];
  const uspKeywords = ['unique', 'only', 'first', 'best', 'leading'];

  [...(parsed.headings?.h1 || []), ...(parsed.headings?.h2 || [])].forEach((heading: string) => {
    if (uspKeywords.some(kw => heading.toLowerCase().includes(kw))) {
      unique_selling_points.push(heading);
    }
  });

  return {
    product_features: product_features.slice(0, 10),
    value_propositions: value_propositions.slice(0, 5),
    target_audience_hints: target_audience_hints.slice(0, 5),
    unique_selling_points: unique_selling_points.slice(0, 5)
  };
}

/**
 * Main scraping endpoint
 */
export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  // CORS - restricted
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
    const { url } = req.body;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'URL is required and must be a string' });
    }

    // Normalize URL
    let normalizedUrl = url.trim();
    if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
      normalizedUrl = 'https://' + normalizedUrl;
    }

    // Validate URL format
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(normalizedUrl);
    } catch (_) {
      return res.status(400).json({ error: 'Invalid URL format' });
    }

    // Enforce HTTPS/HTTP only
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return res.status(400).json({ error: 'Only HTTP and HTTPS URLs are allowed' });
    }

    // SSRF Protection: Block private/internal IPs
    if (isPrivateOrReservedHost(parsedUrl.hostname)) {
      return res.status(400).json({ error: 'Internal or private URLs are not allowed' });
    }

    console.log('Scraping website:', normalizedUrl);

    // Fetch HTML (server-side, no CORS issues)
    const fetchResponse = await fetch(normalizedUrl, {
      headers: {
        'User-Agent': 'StrategicMarketingBot/1.0 (Content Analysis)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(15000) // 15 second timeout
    });

    if (!fetchResponse.ok) {
      // Return proper error status, not 200
      return res.status(502).json({
        error: `Failed to fetch website: HTTP ${fetchResponse.status} ${fetchResponse.statusText}`,
        url: normalizedUrl
      });
    }

    const html = await fetchResponse.text();

    if (!html || html.length < 100) {
      return res.status(502).json({
        error: 'Empty or invalid HTML content received from target website',
        url: normalizedUrl
      });
    }

    // Parse HTML
    const parsed = parseHTML(html);

    // Extract insights
    const extracted = extractInsights(parsed);

    const result: ScrapedData = {
      success: true,
      url: normalizedUrl,
      metadata: {
        title: parsed.title,
        description: parsed.description,
        keywords: parsed.keywords,
        og_title: parsed.og_title,
        og_description: parsed.og_description,
        og_image: parsed.og_image
      },
      content: {
        headings: parsed.headings,
        paragraphs: parsed.paragraphs,
        links: parsed.links
      },
      structure: {
        hasNav: parsed.hasNav,
        hasFooter: parsed.hasFooter,
        hasBlog: parsed.hasBlog,
        hasProducts: parsed.hasProducts,
        hasPricing: parsed.hasPricing,
        hasAbout: parsed.hasAbout,
        hasContact: parsed.hasContact
      },
      extracted_info: extracted
    };

    return res.status(200).json(result);

  } catch (error: any) {
    console.error('Scraping error:', error.message);

    // Return proper error status code
    const statusCode = error.name === 'AbortError' ? 504 : 500;
    return res.status(statusCode).json({
      success: false,
      url: req.body?.url || '',
      error: error.name === 'AbortError'
        ? 'Request timed out while fetching the website'
        : 'Failed to scrape website. Please check the URL and try again.'
    });
  }
}
