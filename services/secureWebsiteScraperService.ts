/**
 * Secure Website Scraper Service — Sprint 0 Overhaul
 *
 * Delegates scraping to the backend API (/api/scrape-website).
 * The backend now uses a 4-layer strategy with structured output and
 * confidence scoring on every field.
 *
 * When scraping fails (scrape_method === 'failed'), the caller should
 * surface a text area so the user can paste their homepage copy.
 * Pass the pasted text back via scrapeWebsiteWithPaste().
 */

import type { ScrapedWebsiteData, ConfidenceLevel } from '../types';

// Re-export the type so consumers don't need to import from types directly
export type { ScrapedWebsiteData };

const API_BASE_URL = import.meta.env?.MODE === 'production'
  ? '/api'
  : (typeof process !== 'undefined' && process.env?.VITE_API_BASE_URL)
    ? process.env.VITE_API_BASE_URL
    : 'http://localhost:3000/api';

// ──────────────────────────────────────────────
// PRIMARY SCRAPING CALL
// ──────────────────────────────────────────────

export async function scrapeWebsiteSecure(url: string): Promise<ScrapedWebsiteData> {
  console.log('[scraper] Starting secure scrape for:', url);

  if (!url || url.trim() === '') {
    return buildEmptyResult(url, 'No URL provided');
  }

  try {
    const response = await fetch(`${API_BASE_URL}/scrape-website`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: url.trim() }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP ${response.status}`);
    }

    const data: ScrapedWebsiteData = await response.json();

    // Detect silent failure: success=true but all fields missing
    if (data.success && isSilentFailure(data)) {
      console.warn('[scraper] Silent failure detected — all fields empty despite success=true');
      data.warning = [data.warning, 'No meaningful content was extracted. Please paste your homepage copy below.']
        .filter(Boolean).join(' ');
      data.requires_manual_input = true;
    }

    if (data.success) {
      console.log('[scraper] Scrape completed via method:', data.scrape_method);
      logConfidenceSummary(data);
    } else {
      console.warn('[scraper] Scrape failed:', data.error);
    }

    return data;

  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('[scraper] Fetch failed:', msg);
    return buildEmptyResult(url, `Scraping failed: ${msg}`);
  }
}

// ──────────────────────────────────────────────
// SILENT FAILURE DETECTION
// ──────────────────────────────────────────────

function isSilentFailure(data: ScrapedWebsiteData): boolean {
  if (!data.success) return false;
  const fields = [
    data.product_name?.value,
    data.tagline?.value,
    data.headline?.value,
  ];
  const hasAnyField = fields.some(f => typeof f === 'string' && f.length > 2);
  const hasAnyContent =
    (data.key_features?.value?.length ?? 0) > 0 ||
    (data.value_propositions?.value?.length ?? 0) > 0 ||
    (data.content?.paragraphs?.length ?? 0) > 0;
  return !hasAnyField && !hasAnyContent;
}

// ──────────────────────────────────────────────
// CONFIDENCE SUMMARY LOGGING
// ──────────────────────────────────────────────

function logConfidenceSummary(data: ScrapedWebsiteData): void {
  const fields: Array<[string, ConfidenceLevel | undefined]> = [
    ['product_name', data.product_name?.confidence],
    ['tagline', data.tagline?.confidence],
    ['headline', data.headline?.confidence],
    ['key_features', data.key_features?.confidence],
    ['pricing_model', data.pricing_model?.confidence],
    ['value_propositions', data.value_propositions?.confidence],
    ['social_proof', data.social_proof?.confidence],
    ['ctas', data.ctas?.confidence],
  ];
  const high = fields.filter(([, c]) => c === 'high').map(([n]) => n);
  const missing = fields.filter(([, c]) => c === 'missing').map(([n]) => n);
  console.log('[scraper] High confidence fields:', high);
  if (missing.length) console.warn('[scraper] Missing fields:', missing);
}

// ──────────────────────────────────────────────
// EMPTY RESULT BUILDER
// ──────────────────────────────────────────────

function buildEmptyResult(url: string, message: string): ScrapedWebsiteData {
  const missing = <T>(v: T) => ({ value: v, confidence: 'missing' as ConfidenceLevel });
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
    error: message,
    warning: 'Website content could not be scraped. Please paste your homepage copy below so the AI can use real content.',
  };
}

// ──────────────────────────────────────────────
// FORMAT FOR AI CONSUMPTION (upgraded)
// ──────────────────────────────────────────────

export function formatScrapedDataForAI(scraped: ScrapedWebsiteData): string {
  if (!scraped || (!scraped.success && !scraped.manual_paste)) {
    return `WEBSITE SCRAPING STATUS: Failed\nReason: ${scraped?.error || 'No data'}\nAI must rely on manual intake form data only.`;
  }

  const conf = (level: ConfidenceLevel | undefined) => {
    if (!level || level === 'missing') return '[MISSING]';
    return `[${level.toUpperCase()}]`;
  };

  const parts: string[] = ['=== PRODUCT INTELLIGENCE DOSSIER ===', ''];

  // Scrape method
  parts.push(`Scrape method: ${scraped.scrape_method || 'unknown'}`);
  if (scraped.requires_manual_input) parts.push('NOTE: Manual input required for complete picture.');
  parts.push('');

  // Core identity
  parts.push('--- CORE IDENTITY ---');
  if (scraped.product_name?.value) parts.push(`Product Name ${conf(scraped.product_name.confidence)}: ${scraped.product_name.value}`);
  if (scraped.tagline?.value) parts.push(`Tagline ${conf(scraped.tagline.confidence)}: ${scraped.tagline.value}`);
  if (scraped.headline?.value) parts.push(`Primary Headline ${conf(scraped.headline.confidence)}: ${scraped.headline.value}`);
  // Legacy metadata fallback
  if (!scraped.tagline?.value && scraped.metadata?.description) parts.push(`Meta Description: ${scraped.metadata.description}`);
  parts.push('');

  // Key features
  if (scraped.key_features?.value?.length) {
    parts.push(`--- KEY FEATURES ${conf(scraped.key_features.confidence)} ---`);
    scraped.key_features.value.forEach(f => parts.push(`  • ${f}`));
    parts.push('');
  }

  // Pricing
  if (scraped.pricing_model?.value) {
    parts.push(`--- PRICING MODEL ${conf(scraped.pricing_model.confidence)} ---`);
    parts.push(`  ${scraped.pricing_model.value}`);
    parts.push('');
  }

  // Value propositions
  if (scraped.value_propositions?.value?.length) {
    parts.push(`--- VALUE PROPOSITIONS ${conf(scraped.value_propositions.confidence)} ---`);
    scraped.value_propositions.value.forEach(v => parts.push(`  • ${v}`));
    parts.push('');
  }

  // Target customer language
  if (scraped.target_customer_language?.value?.length) {
    parts.push(`--- TARGET CUSTOMER LANGUAGE ${conf(scraped.target_customer_language.confidence)} ---`);
    scraped.target_customer_language.value.forEach(t => parts.push(`  • ${t}`));
    parts.push('');
  }

  // Social proof
  const sp = scraped.social_proof?.value;
  if (sp && (sp.testimonials.length || sp.numbers.length)) {
    parts.push(`--- SOCIAL PROOF ${conf(scraped.social_proof.confidence)} ---`);
    sp.testimonials.forEach(t => parts.push(`  Quote: "${t}"`));
    sp.numbers.forEach(n => parts.push(`  Stat: ${n}`));
    if (sp.logos.length) parts.push(`  Logos/Partners: ${sp.logos.join(', ')}`);
    parts.push('');
  }

  // Brand voice
  if (scraped.brand_voice?.value) {
    parts.push(`--- BRAND VOICE ${conf(scraped.brand_voice.confidence)} ---`);
    parts.push(`  ${scraped.brand_voice.value}`);
    parts.push('');
  }

  // Social handles
  const handles = scraped.social_media_handles?.value;
  if (handles && Object.keys(handles).length) {
    parts.push(`--- SOCIAL MEDIA HANDLES ${conf(scraped.social_media_handles.confidence)} ---`);
    Object.entries(handles).forEach(([platform, handle]) => parts.push(`  ${platform}: @${handle}`));
    parts.push('');
  }

  // CTAs
  if (scraped.ctas?.value?.length) {
    parts.push(`--- CALLS TO ACTION ${conf(scraped.ctas.confidence)} ---`);
    scraped.ctas.value.forEach(cta => parts.push(`  • "${cta}"`));
    parts.push('');
  }

  // Blog topics
  if (scraped.blog_topics?.value?.length) {
    parts.push(`--- BLOG TOPICS ${conf(scraped.blog_topics.confidence)} ---`);
    scraped.blog_topics.value.forEach(t => parts.push(`  • ${t}`));
    parts.push('');
  }

  // Manual paste
  if (scraped.manual_paste) {
    parts.push('--- USER-PROVIDED HOMEPAGE COPY ---');
    parts.push(scraped.manual_paste.slice(0, 3000));
    parts.push('');
  }

  parts.push('=== END DOSSIER ===');
  return parts.join('\n');
}
