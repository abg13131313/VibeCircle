/**
 * Secure Website Scraping API
 * Replaces public CORS proxies with own server-side scraping
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';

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
 * Parse HTML content (server-side)
 */
function parseHTML(html: string): ScrapedData['content'] & ScrapedData['metadata'] & ScrapedData['structure'] {
  // Use regex parsing since we don't have DOM on server
  // Note: For production, use a proper HTML parser like 'cheerio' or 'jsdom'

  const extractMetaTag = (name: string): string | undefined => {
    const regex = new RegExp(`<meta\\s+name=["']${name}["']\\s+content=["']([^"']+)["']`, 'i');
    const match = html.match(regex);
    return match?.[1];
  };

  const extractOGTag = (property: string): string | undefined => {
    const regex = new RegExp(`<meta\\s+property=["']og:${property}["']\\s+content=["']([^"']+)["']`, 'i');
    const match = html.match(regex);
    return match?.[1];
  };

  const extractTitle = (): string | undefined => {
    const match = html.match(/<title>([^<]+)<\/title>/i);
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
      internal: [],
      external: []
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
  const allText = [
    ...(parsed.headings?.h1 || []),
    ...(parsed.headings?.h2 || []),
    ...(parsed.headings?.h3 || []),
    ...(parsed.paragraphs || [])
  ].join(' ').toLowerCase();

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
  // CORS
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
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    // Validate URL
    let normalizedUrl = url.trim();
    if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
      normalizedUrl = 'https://' + normalizedUrl;
    }

    try {
      new URL(normalizedUrl); // Validate format
    } catch (e) {
      return res.status(400).json({ error: 'Invalid URL format' });
    }

    console.log('🌐 Scraping website:', normalizedUrl);

    // Fetch HTML (server-side, no CORS issues)
    const fetchResponse = await fetch(normalizedUrl, {
      headers: {
        'User-Agent': 'StrategicMarketingBot/1.0 (Scraper)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      signal: AbortSignal.timeout(15000) // 15 second timeout
    });

    if (!fetchResponse.ok) {
      throw new Error(`HTTP ${fetchResponse.status}: ${fetchResponse.statusText}`);
    }

    const html = await fetchResponse.text();

    if (!html || html.length < 100) {
      throw new Error('Empty or invalid HTML content received');
    }

    console.log('✅ HTML fetched successfully');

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

    console.log('✅ Website scraping completed successfully');

    return res.status(200).json(result);

  } catch (error: any) {
    console.error('❌ Scraping error:', error);

    return res.status(200).json({
      success: false,
      url: req.body?.url || '',
      metadata: {},
      content: {
        headings: { h1: [], h2: [], h3: [] },
        paragraphs: [],
        links: { internal: [], external: [] }
      },
      structure: {
        hasNav: false,
        hasFooter: false,
        hasBlog: false,
        hasProducts: false,
        hasPricing: false,
        hasAbout: false,
        hasContact: false
      },
      extracted_info: {
        product_features: [],
        value_propositions: [],
        target_audience_hints: [],
        unique_selling_points: []
      },
      error: error.message || 'Scraping failed'
    });
  }
}
