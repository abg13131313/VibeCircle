/**
 * Secure Website Scraping API — Sprint 0 Overhaul
 *
 * 4-layer scraping strategy (per sprint plan):
 *   Layer 1 — Direct fetch with browser-like UA
 *   Layer 2 — Readability-style extraction (strip nav/footer/scripts)
 *   Layer 3 — Metadata-only (title, meta, og, JSON-LD, schema.org)
 *   Layer 4 — Failure flag → prompt user to paste homepage copy
 *
 * Returns structured output with confidence scoring on every field.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { URL } from 'url';

// ============================================================
// OUTPUT TYPES
// ============================================================

export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'missing';
export type ScrapeMethod = 'direct' | 'readability' | 'metadata_only' | 'failed';

export interface ScoredField<T> {
  value: T;
  confidence: ConfidenceLevel;
}

export interface StructuredScrapedData {
  success: boolean;
  url: string;
  scrape_method: ScrapeMethod;
  requires_manual_input: boolean;
  product_name: ScoredField<string>;
  tagline: ScoredField<string>;
  headline: ScoredField<string>;
  key_features: ScoredField<string[]>;
  pricing_model: ScoredField<string>;
  target_customer_language: ScoredField<string[]>;
  value_propositions: ScoredField<string[]>;
  social_proof: ScoredField<{ testimonials: string[]; logos: string[]; numbers: string[] }>;
  brand_voice: ScoredField<string>;
  social_media_handles: ScoredField<Record<string, string>>;
  blog_topics: ScoredField<string[]>;
  ctas: ScoredField<string[]>;
  // Legacy fields for backward compatibility
  metadata: {
    title?: string;
    description?: string;
    keywords?: string[];
    og_title?: string;
    og_description?: string;
    og_image?: string;
  };
  content: {
    headings: { h1: string[]; h2: string[]; h3: string[] };
    paragraphs: string[];
    links: { internal: string[]; external: string[] };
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
  warning?: string;
  scrape_layers_attempted?: string[];
}

// ============================================================
// SSRF PROTECTION
// ============================================================

function isPrivateOrReservedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.local')
  ) {
    return true;
  }
  const privateRanges = [
    /^10\./,
    /^172\.(1[6-9]|2\d|3[01])\./,
    /^192\.168\./,
    /^169\.254\./,
    /^fc[0-9a-f]{2}:/i,
    /^fe80:/i,
  ];
  return privateRanges.some(r => r.test(lower));
}

// ============================================================
// CORS
// ============================================================

function getAllowedOrigin(req: VercelRequest): string {
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map(o => o.trim()).filter(Boolean);
  const requestOrigin = req.headers.origin || '';
  if (allowedOrigins.length > 0 && allowedOrigins.includes(requestOrigin)) {
    return requestOrigin;
  }
  if (process.env.NODE_ENV !== 'production') {
    // In development, allow all localhost origins
    if (!requestOrigin || requestOrigin.startsWith('http://localhost') || requestOrigin.startsWith('http://127.0.0.1')) {
      return requestOrigin || '*';
    }
  }
  // If no allowed origins are configured, allow all (permissive fallback so scraping isn't silently blocked)
  if (allowedOrigins.length === 0 && requestOrigin) {
    return requestOrigin;
  }
  return '';
}

// ============================================================
// HTML UTILITIES
// ============================================================

/** Strip tags from a string, returning plain text */
function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

/** Extract content of a specific meta tag */
function extractMeta(html: string, name: string): string | undefined {
  const patterns = [
    new RegExp(`<meta\\s+(?:[^>]*?\\s)?name=["']${name}["'][^>]*?content=["']([^"']{1,500})["']`, 'i'),
    new RegExp(`<meta\\s+(?:[^>]*?\\s)?content=["']([^"']{1,500})["'][^>]*?name=["']${name}["']`, 'i'),
  ];
  for (const p of patterns) {
    const m = html.match(p);
    if (m?.[1]) return m[1].trim();
  }
}

function extractOG(html: string, property: string): string | undefined {
  const patterns = [
    new RegExp(`<meta\\s+(?:[^>]*?\\s)?property=["']og:${property}["'][^>]*?content=["']([^"']{1,500})["']`, 'i'),
    new RegExp(`<meta\\s+(?:[^>]*?\\s)?content=["']([^"']{1,500})["'][^>]*?property=["']og:${property}["']`, 'i'),
  ];
  for (const p of patterns) {
    const m = html.match(p);
    if (m?.[1]) return m[1].trim();
  }
}

function extractTitle(html: string): string | undefined {
  const m = html.match(/<title[^>]*>([^<]{1,200})<\/title>/i);
  return m?.[1]?.trim();
}

function extractTagsByRegex(html: string, tag: string, limit = 20): string[] {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]{1,300}?)<\\/${tag}>`, 'gi');
  const results: string[] = [];
  let match;
  while ((match = regex.exec(html)) !== null && results.length < limit) {
    const text = stripTags(match[1]).trim();
    if (text.length > 2) results.push(text);
  }
  return results;
}

/** Remove boilerplate sections (nav, header, footer, scripts, styles) */
function stripBoilerplate(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<nav[\s\S]*?<\/nav>/gi, '')
    .replace(/<header[\s\S]*?<\/header>/gi, '')
    .replace(/<footer[\s\S]*?<\/footer>/gi, '')
    .replace(/<aside[\s\S]*?<\/aside>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');
}

/** Extract JSON-LD structured data */
function extractJsonLD(html: string): any[] {
  const results: any[] = [];
  const regex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    try {
      const data = JSON.parse(match[1].trim());
      results.push(data);
    } catch {
      // ignore malformed JSON-LD
    }
  }
  return results;
}

/** Extract social media handles from page content */
function extractSocialHandles(html: string): Record<string, string> {
  const handles: Record<string, string> = {};
  const patterns: Record<string, RegExp> = {
    twitter: /(?:twitter\.com|x\.com)\/([A-Za-z0-9_]{1,50})(?:[^A-Za-z0-9_]|$)/,
    linkedin: /linkedin\.com\/(?:company|in)\/([A-Za-z0-9_-]{1,100})(?:[^A-Za-z0-9_-]|$)/,
    instagram: /instagram\.com\/([A-Za-z0-9_.]{1,50})(?:[^A-Za-z0-9_.]|$)/,
    facebook: /facebook\.com\/([A-Za-z0-9_.]{1,100})(?:[^A-Za-z0-9_.]|$)/,
    youtube: /youtube\.com\/(?:channel\/|user\/|@)([A-Za-z0-9_.@-]{1,100})(?:[^A-Za-z0-9_.]|$)/,
    tiktok: /tiktok\.com\/@([A-Za-z0-9_.]{1,100})(?:[^A-Za-z0-9_.]|$)/,
  };
  for (const [platform, pattern] of Object.entries(patterns)) {
    const m = html.match(pattern);
    if (m?.[1] && !['sharer', 'share', 'intent', 'plugins', 'pages'].includes(m[1].toLowerCase())) {
      handles[platform] = m[1];
    }
  }
  return handles;
}

/** Extract numbers that look like social proof (%, numbers with context) */
function extractSocialProofNumbers(html: string): string[] {
  const text = stripTags(html);
  const patterns = [
    /\d[\d,]+\s*(?:\+)?\s*(?:customers?|users?|clients?|companies|brands|businesses)/gi,
    /\d+%\s+(?:increase|improvement|reduction|faster|better|more|saved|growth)/gi,
    /(?:increase|improvement|reduction|faster|better|more|saved|growth)\s+(?:by|of)\s+\d+%/gi,
    /\$[\d,.]+[MBK]?\s+(?:saved|generated|revenue)/gi,
    /(?:trusted by|used by|loved by)\s+[\d,]+\+?\s+(?:customers?|users?|businesses?)/gi,
  ];
  const results: string[] = [];
  for (const p of patterns) {
    const matches = text.match(p) || [];
    results.push(...matches.map(m => m.trim()));
  }
  return [...new Set(results)].slice(0, 8);
}

/** Extract CTAs from buttons and prominent links */
function extractCTAs(html: string): string[] {
  const ctas: string[] = [];
  // Button text
  const btnRegex = /<button[^>]*>([\s\S]{1,80}?)<\/button>/gi;
  let m;
  while ((m = btnRegex.exec(html)) !== null) {
    const text = stripTags(m[1]).trim();
    if (text.length > 2 && text.length < 60) ctas.push(text);
  }
  // Links with common CTA classes
  const linkRegex = /<a[^>]*(?:class|role)=["'][^"']*(?:btn|button|cta|primary)[^"']*["'][^>]*>([\s\S]{1,80}?)<\/a>/gi;
  while ((m = linkRegex.exec(html)) !== null) {
    const text = stripTags(m[1]).trim();
    if (text.length > 2 && text.length < 60) ctas.push(text);
  }
  return [...new Set(ctas)].slice(0, 8);
}

/** Extract pricing-related text */
function extractPricingModel(html: string): string {
  const pricingKeywords = ['pricing', 'plans', 'per month', 'per year', '/mo', '/yr', 'free trial', 'freemium', 'enterprise', 'starter', 'pro plan', 'basic plan', 'professional'];
  const lowerHtml = html.toLowerCase();
  const hasPricing = pricingKeywords.some(k => lowerHtml.includes(k));
  if (!hasPricing) return '';

  // Look for pricing patterns
  if (lowerHtml.includes('freemium') || (lowerHtml.includes('free') && lowerHtml.includes('paid'))) {
    return 'Freemium';
  }
  if (lowerHtml.includes('free trial')) {
    return 'Free trial offered';
  }
  if (lowerHtml.includes('/mo') || lowerHtml.includes('per month')) {
    // Look for pricing tiers
    const priceMatches = html.match(/\$[\d,.]+\s*(?:\/mo|\/month|per month)/gi) || [];
    if (priceMatches.length > 0) {
      return `Monthly subscription — ${priceMatches.slice(0, 3).join(', ')}`;
    }
    return 'Monthly subscription';
  }
  if (lowerHtml.includes('contact') && lowerHtml.includes('enterprise')) {
    return 'Enterprise / contact for pricing';
  }
  return 'Paid — see pricing page';
}

// ============================================================
// CONFIDENCE SCORING
// ============================================================

function scoreField<T>(value: T, isPresent: boolean, quality: 'high' | 'medium' | 'low'): ScoredField<T> {
  if (!isPresent || (Array.isArray(value) && (value as any[]).length === 0) || value === '') {
    return { value, confidence: 'missing' };
  }
  return { value, confidence: quality };
}

// ============================================================
// LAYER 1: DIRECT FETCH
// ============================================================

async function fetchDirect(url: string): Promise<{ html: string; ok: boolean; status?: number; error?: string }> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const resp = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate, br',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
        },
        redirect: 'follow',
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!resp.ok) {
        return { html: '', ok: false, status: resp.status, error: `HTTP ${resp.status} ${resp.statusText}` };
      }
      const html = await resp.text();
      return { html, ok: html.length >= 100 };
    } finally {
      clearTimeout(timeout);
    }
  } catch (err: any) {
    return { html: '', ok: false, error: err.message || 'Fetch failed' };
  }
}

// ============================================================
// LAYER 2: READABILITY EXTRACTION (strip boilerplate)
// ============================================================

function extractReadability(rawHtml: string): string {
  // Strip boilerplate sections, then extract main content
  const cleaned = stripBoilerplate(rawHtml);
  // Try to find main content area
  const mainPatterns = [
    /<main[^>]*>([\s\S]*?)<\/main>/i,
    /<article[^>]*>([\s\S]*?)<\/article>/i,
    /<div[^>]*(?:class|id)=["'][^"']*(?:main|content|body|page)[^"']*["'][^>]*>([\s\S]{500,}?)<\/div>/i,
  ];
  for (const pattern of mainPatterns) {
    const m = cleaned.match(pattern);
    if (m?.[1] && m[1].length > 200) return m[1];
  }
  return cleaned;
}

// ============================================================
// LAYER 3: METADATA ONLY
// ============================================================

function buildMetadataOnlyResult(html: string, url: string): Partial<StructuredScrapedData> {
  const title = extractTitle(html);
  const description = extractMeta(html, 'description');
  const ogTitle = extractOG(html, 'title');
  const ogDescription = extractOG(html, 'description');
  const ogImage = extractOG(html, 'image');
  const jsonLd = extractJsonLD(html);

  let productName = '';
  let tagline = '';
  for (const ld of jsonLd) {
    if (ld['@type'] === 'Organization' || ld['@type'] === 'WebSite' || ld['@type'] === 'Product') {
      productName = productName || ld.name || '';
      tagline = tagline || ld.description || '';
    }
  }

  return {
    scrape_method: 'metadata_only',
    product_name: scoreField(productName || ogTitle || title || '', !!(productName || ogTitle || title), 'low'),
    tagline: scoreField(ogDescription || description || tagline || '', !!(ogDescription || description || tagline), 'low'),
    headline: scoreField(title || '', !!title, 'low'),
    metadata: {
      title,
      description,
      og_title: ogTitle,
      og_description: ogDescription,
      og_image: ogImage,
    },
  };
}

// ============================================================
// FULL PARSE FROM HTML
// ============================================================

function parseFullHtml(html: string, url: string): StructuredScrapedData {
  const readableHtml = extractReadability(html);
  const lowerHtml = html.toLowerCase();
  const lowerReadable = readableHtml.toLowerCase();

  const title = extractTitle(html);
  const description = extractMeta(html, 'description');
  const keywords = extractMeta(html, 'keywords')?.split(',').map(k => k.trim()).filter(Boolean);
  const ogTitle = extractOG(html, 'title');
  const ogDescription = extractOG(html, 'description');
  const ogImage = extractOG(html, 'image');

  const h1s = extractTagsByRegex(readableHtml, 'h1', 5);
  const h2s = extractTagsByRegex(readableHtml, 'h2', 15);
  const h3s = extractTagsByRegex(readableHtml, 'h3', 15);
  const paragraphs = extractTagsByRegex(readableHtml, 'p', 20).filter(p => p.length > 30 && p.length < 600);

  const jsonLd = extractJsonLD(html);

  // === Product Name ===
  let productName = '';
  for (const ld of jsonLd) {
    if (ld['@type'] === 'Organization' || ld['@type'] === 'WebSite') {
      productName = ld.name || '';
      break;
    }
  }
  if (!productName) {
    // Try og:site_name
    const ogSiteName = extractOG(html, 'site_name');
    productName = ogSiteName || '';
  }
  if (!productName && title) {
    // Extract from title (before | or - or :)
    const titleParts = title.split(/[\|\-—:]/);
    productName = titleParts[0].trim();
  }

  // === Tagline / Headline ===
  const tagline = ogDescription || description || '';
  const headline = h1s[0] || ogTitle || title || '';

  // === Key Features ===
  const featureKeywords = ['feature', 'capability', 'benefit', 'how it works', 'what you get', 'solution', 'tool', 'dashboard', 'reporting', 'integration', 'automation'];
  const keyFeatures: string[] = [];
  for (const h of [...h2s, ...h3s]) {
    if (featureKeywords.some(k => h.toLowerCase().includes(k))) {
      keyFeatures.push(h);
    }
  }
  // Also add h2s that look like feature names (short, no common nav words)
  const navWords = new Set(['blog', 'about', 'contact', 'pricing', 'login', 'sign up', 'sign in', 'terms', 'privacy', 'faq', 'resources', 'home']);
  for (const h of h2s) {
    if (!navWords.has(h.toLowerCase()) && h.length < 80 && !keyFeatures.includes(h)) {
      keyFeatures.push(h);
    }
  }

  // === Pricing Model ===
  const pricingModel = extractPricingModel(html);

  // === Target Customer Language ===
  const customerKeywords = ['for teams', 'for businesses', 'for startups', 'for enterprise', 'for small business', 'for developers', 'for marketers', 'for agencies', 'for founders', 'ideal for', 'designed for', 'built for', 'perfect for'];
  const targetLanguage: string[] = [];
  const allText = [...h1s, ...h2s, ...paragraphs.slice(0, 10)];
  for (const text of allText) {
    if (customerKeywords.some(k => text.toLowerCase().includes(k))) {
      targetLanguage.push(text.slice(0, 120));
    }
  }

  // === Value Propositions ===
  const valueKeywords = ['save', 'reduce', 'increase', 'improve', 'faster', 'easier', 'automate', 'boost', 'grow', 'streamline', 'simplify', 'eliminate', 'never again', 'without'];
  const valueProps: string[] = [];
  for (const text of [...h1s, ...h2s, ...paragraphs.slice(0, 12)]) {
    if (valueKeywords.some(k => text.toLowerCase().includes(k))) {
      valueProps.push(text.slice(0, 150));
    }
  }

  // === Social Proof ===
  const testimonialKeywords = ['testimonial', 'review', 'quote', 'said', 'says', 'love', 'amazing', 'game changer', 'changed my'];
  const testimonials: string[] = [];
  for (const p of paragraphs) {
    if (testimonialKeywords.some(k => p.toLowerCase().includes(k)) && p.includes('"') || p.startsWith('"') || p.includes('\u201c')) {
      testimonials.push(p.slice(0, 200));
    }
  }
  const numbers = extractSocialProofNumbers(html);

  // Logo extraction (look for img alt containing company/partner logos)
  const logoRegex = /<img[^>]*alt=["']([^"']{2,60})["'][^>]*>/gi;
  const logos: string[] = [];
  let logoMatch;
  while ((logoMatch = logoRegex.exec(html)) !== null) {
    const alt = logoMatch[1];
    if (/logo|partner|client|trusted/i.test(logoMatch[0]) && alt.length > 2) {
      logos.push(alt);
    }
  }

  // === Brand Voice ===
  let brandVoice = '';
  const fullText = paragraphs.slice(0, 5).join(' ');
  if (fullText) {
    // Infer from tone of first paragraphs
    const hasConversational = /you |your |we |our /i.test(fullText);
    const hasTechnical = /api|sdk|integration|developer|backend|frontend/i.test(fullText);
    const hasFormal = /solutions|enterprise|professional|organization/i.test(fullText);
    const hasFriendly = /easy|simple|fun|love|amazing|great/i.test(fullText);
    if (hasTechnical) brandVoice = 'Technical, developer-focused';
    else if (hasFormal) brandVoice = 'Professional, enterprise-oriented';
    else if (hasFriendly && hasConversational) brandVoice = 'Friendly, conversational, approachable';
    else if (hasConversational) brandVoice = 'Direct, conversational';
    else brandVoice = 'Professional';
  }

  // === Social Media Handles ===
  const socialHandles = extractSocialHandles(html);

  // === Blog Topics ===
  const blogTopics: string[] = [];
  const hasBlog = lowerHtml.includes('blog') || lowerHtml.includes('/blog');
  if (hasBlog) {
    // Look for blog-related h2/h3 links
    const articleTitleRegex = /<(?:h[123]|a)[^>]*>([\s\S]{10,120}?)<\/(?:h[123]|a)>/gi;
    let artMatch;
    while ((artMatch = articleTitleRegex.exec(html)) !== null && blogTopics.length < 6) {
      const text = stripTags(artMatch[1]).trim();
      if (text.length > 15 && text.length < 120 && /[A-Z]/.test(text[0])) {
        blogTopics.push(text);
      }
    }
  }

  // === CTAs ===
  const ctas = extractCTAs(html);

  // === Legacy compatibility fields ===
  const structure = {
    hasNav: lowerHtml.includes('<nav') || lowerHtml.includes('navigation'),
    hasFooter: lowerHtml.includes('<footer'),
    hasBlog,
    hasProducts: lowerHtml.includes('product'),
    hasPricing: lowerHtml.includes('pricing') || lowerHtml.includes('plans'),
    hasAbout: lowerHtml.includes('about'),
    hasContact: lowerHtml.includes('contact'),
  };

  const uspKeywords = ['unique', 'only', 'first', 'best', 'leading'];
  const usps = [...h1s, ...h2s].filter(h => uspKeywords.some(k => h.toLowerCase().includes(k))).slice(0, 5);

  // === Confidence scoring ===
  const nameConf: ConfidenceLevel = productName.length > 2 ? (jsonLd.length > 0 ? 'high' : 'medium') : 'low';
  const taglineConf: ConfidenceLevel = tagline.length > 10 ? 'high' : tagline.length > 0 ? 'medium' : 'missing';
  const headlineConf: ConfidenceLevel = headline.length > 5 ? 'high' : 'missing';
  const featuresConf: ConfidenceLevel = keyFeatures.length >= 3 ? 'high' : keyFeatures.length > 0 ? 'medium' : 'missing';
  const pricingConf: ConfidenceLevel = pricingModel ? (lowerHtml.includes('pricing') ? 'high' : 'medium') : 'missing';
  const targetConf: ConfidenceLevel = targetLanguage.length > 0 ? 'medium' : 'missing';
  const valueConf: ConfidenceLevel = valueProps.length >= 2 ? 'medium' : valueProps.length > 0 ? 'low' : 'missing';
  const socialProofConf: ConfidenceLevel = (testimonials.length > 0 || numbers.length > 0) ? 'medium' : 'missing';
  const voiceConf: ConfidenceLevel = brandVoice ? 'low' : 'missing';
  const socialConf: ConfidenceLevel = Object.keys(socialHandles).length > 0 ? 'high' : 'missing';
  const blogConf: ConfidenceLevel = blogTopics.length > 0 ? 'medium' : hasBlog ? 'low' : 'missing';
  const ctasConf: ConfidenceLevel = ctas.length >= 2 ? 'high' : ctas.length > 0 ? 'medium' : 'missing';

  // Determine scrape method quality
  const hasRichContent = keyFeatures.length > 0 || valueProps.length > 0 || paragraphs.length > 3;
  const scrapeMethod: ScrapeMethod = hasRichContent ? 'direct' : 'readability';

  return {
    success: true,
    url,
    scrape_method: scrapeMethod,
    requires_manual_input: false,
    product_name: { value: productName, confidence: nameConf },
    tagline: { value: tagline, confidence: taglineConf },
    headline: { value: headline, confidence: headlineConf },
    key_features: { value: keyFeatures.slice(0, 12), confidence: featuresConf },
    pricing_model: { value: pricingModel, confidence: pricingConf },
    target_customer_language: { value: targetLanguage.slice(0, 8), confidence: targetConf },
    value_propositions: { value: valueProps.slice(0, 8), confidence: valueConf },
    social_proof: { value: { testimonials: testimonials.slice(0, 3), logos: logos.slice(0, 8), numbers }, confidence: socialProofConf },
    brand_voice: { value: brandVoice, confidence: voiceConf },
    social_media_handles: { value: socialHandles, confidence: socialConf },
    blog_topics: { value: blogTopics, confidence: blogConf },
    ctas: { value: ctas, confidence: ctasConf },
    metadata: { title, description, keywords, og_title: ogTitle, og_description: ogDescription, og_image: ogImage },
    content: {
      headings: { h1: h1s, h2: h2s, h3: h3s },
      paragraphs,
      links: { internal: [], external: [] },
    },
    structure,
    extracted_info: {
      product_features: keyFeatures.slice(0, 10),
      value_propositions: valueProps.slice(0, 5),
      target_audience_hints: targetLanguage.slice(0, 5),
      unique_selling_points: usps,
    },
  };
}

// ============================================================
// BUILD FAILURE RESULT
// ============================================================

function buildFailureResult(url: string, error: string): StructuredScrapedData {
  const missing = <T>(v: T): ScoredField<T> => ({ value: v, confidence: 'missing' });
  return {
    success: false,
    url,
    scrape_method: 'failed',
    requires_manual_input: true,
    product_name: missing(''),
    tagline: missing(''),
    headline: missing(''),
    key_features: missing([]),
    pricing_model: missing(''),
    target_customer_language: missing([]),
    value_propositions: missing([]),
    social_proof: missing({ testimonials: [], logos: [], numbers: [] }),
    brand_voice: missing(''),
    social_media_handles: missing({}),
    blog_topics: missing([]),
    ctas: missing([]),
    metadata: {},
    content: { headings: { h1: [], h2: [], h3: [] }, paragraphs: [], links: { internal: [], external: [] } },
    structure: { hasNav: false, hasFooter: false, hasBlog: false, hasProducts: false, hasPricing: false, hasAbout: false, hasContact: false },
    extracted_info: { product_features: [], value_propositions: [], target_audience_hints: [], unique_selling_points: [] },
    error,
    warning: 'Website could not be scraped. Please paste your homepage copy below so the AI can use real content.',
  };
}

// ============================================================
// MAIN HANDLER
// ============================================================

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
    const { url } = req.body;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'URL is required and must be a string' });
    }

    let normalizedUrl = url.trim();
    if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
      normalizedUrl = 'https://' + normalizedUrl;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(normalizedUrl);
    } catch {
      return res.status(400).json({ error: 'Invalid URL format' });
    }

    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return res.status(400).json({ error: 'Only HTTP and HTTPS URLs are allowed' });
    }

    if (isPrivateOrReservedHost(parsedUrl.hostname)) {
      return res.status(400).json({ error: 'Internal or private URLs are not allowed' });
    }

    console.log('[scrape] Starting 4-layer scrape for:', normalizedUrl);
    const layersAttempted: string[] = [];

    // ── LAYER 1: Direct fetch ──────────────────────────────
    layersAttempted.push('direct_fetch');
    const layer1 = await fetchDirect(normalizedUrl);

    if (layer1.ok && layer1.html.length >= 500) {
      console.log('[scrape] Layer 1 (direct) succeeded — HTML length:', layer1.html.length);
      const result = parseFullHtml(layer1.html, normalizedUrl);
      result.scrape_layers_attempted = layersAttempted;

      // Check if we got meaningful content; if not, try readability on same HTML
      const hasContent = result.key_features.value.length > 0 || result.value_propositions.value.length > 0;
      if (!hasContent) {
        layersAttempted.push('readability_extraction');
        console.log('[scrape] Layer 2 (readability) applied to improve extraction');
        // Re-parse with aggressive boilerplate stripping
        const stripped = stripBoilerplate(layer1.html);
        const result2 = parseFullHtml(stripped, normalizedUrl);
        result2.scrape_layers_attempted = layersAttempted;
        result2.scrape_method = 'readability';
        return res.status(200).json(result2);
      }

      return res.status(200).json(result);
    }

    console.log('[scrape] Layer 1 failed:', layer1.error || `status ${layer1.status}`);

    // ── LAYER 2: Retry with different UA (headless-style) ──
    layersAttempted.push('retry_different_ua');
    let layer2Html = '';
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
        const resp = await fetch(normalizedUrl, {
          headers: {
            'User-Agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)',
            'Accept': 'text/html,application/xhtml+xml',
          },
          redirect: 'follow',
          signal: controller.signal,
        });
        if (resp.ok) layer2Html = await resp.text();
      } finally {
        clearTimeout(timeout);
      }
    } catch {
      // continue to next layer
    }

    if (layer2Html.length >= 200) {
      console.log('[scrape] Layer 2 (retry UA) succeeded');
      const result = parseFullHtml(layer2Html, normalizedUrl);
      result.scrape_layers_attempted = layersAttempted;
      result.scrape_method = 'readability';
      return res.status(200).json(result);
    }

    // ── LAYER 3: Metadata only (from partial HTML if any) ──
    layersAttempted.push('metadata_only');
    console.log('[scrape] Layer 3 (metadata only) attempted');
    const partialHtml = layer1.html || layer2Html;
    if (partialHtml.length > 50) {
      const base = buildMetadataOnlyResult(partialHtml, normalizedUrl);
      const result: StructuredScrapedData = {
        success: true,
        url: normalizedUrl,
        scrape_method: 'metadata_only',
        requires_manual_input: true,
        product_name: base.product_name || { value: '', confidence: 'missing' },
        tagline: base.tagline || { value: '', confidence: 'missing' },
        headline: base.headline || { value: '', confidence: 'missing' },
        key_features: { value: [], confidence: 'missing' },
        pricing_model: { value: '', confidence: 'missing' },
        target_customer_language: { value: [], confidence: 'missing' },
        value_propositions: { value: [], confidence: 'missing' },
        social_proof: { value: { testimonials: [], logos: [], numbers: [] }, confidence: 'missing' },
        brand_voice: { value: '', confidence: 'missing' },
        social_media_handles: { value: {}, confidence: 'missing' },
        blog_topics: { value: [], confidence: 'missing' },
        ctas: { value: [], confidence: 'missing' },
        metadata: base.metadata || {},
        content: { headings: { h1: [], h2: [], h3: [] }, paragraphs: [], links: { internal: [], external: [] } },
        structure: { hasNav: false, hasFooter: false, hasBlog: false, hasProducts: false, hasPricing: false, hasAbout: false, hasContact: false },
        extracted_info: { product_features: [], value_propositions: [], target_audience_hints: [], unique_selling_points: [] },
        scrape_layers_attempted: layersAttempted,
        warning: 'Only metadata could be extracted. Paste your homepage copy below for richer AI analysis.',
      };
      return res.status(200).json(result);
    }

    // ── LAYER 4: Full failure — surface to user ─────────────
    layersAttempted.push('failed');
    console.log('[scrape] All layers failed — returning failure with manual input prompt');
    const failure = buildFailureResult(normalizedUrl, layer1.error || 'All scraping layers failed');
    failure.scrape_layers_attempted = layersAttempted;
    return res.status(200).json(failure); // Return 200 so frontend can handle gracefully

  } catch (error: any) {
    console.error('[scrape] Unexpected error:', error.message);
    return res.status(500).json(
      buildFailureResult(req.body?.url || '', `Unexpected error: ${error.message}`)
    );
  }
}
