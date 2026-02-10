/**
 * Website Scraper Service
 * Extracts content and metadata from user's website to enhance AI context
 */

export interface ScrapedWebsiteData {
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
    images: {
      src: string;
      alt: string;
    }[];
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
}

/**
 * Scrape website using a serverless API or CORS proxy
 * Falls back gracefully if scraping fails
 */
export async function scrapeWebsite(url: string): Promise<ScrapedWebsiteData> {
  console.log('🌐 Starting website scraping for:', url);
  
  // Validate URL
  if (!url || url.trim() === '') {
    return createEmptyResult(url, 'No URL provided');
  }
  
  // Ensure URL has protocol
  let normalizedUrl = url.trim();
  if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
    normalizedUrl = 'https://' + normalizedUrl;
  }
  
  try {
    // Validate URL format
    new URL(normalizedUrl);
  } catch (e) {
    console.warn('⚠️ Invalid URL format:', url);
    return createEmptyResult(url, 'Invalid URL format');
  }
  
  try {
    // Try multiple CORS proxies with fallback
    const proxies = [
      {
        name: 'CORS Anywhere (Heroku)',
        url: `https://cors-anywhere.herokuapp.com/${normalizedUrl}`,
        extractHtml: (data: any) => typeof data === 'string' ? data : data.contents
      },
      {
        name: 'AllOrigins',
        url: `https://api.allorigins.win/raw?url=${encodeURIComponent(normalizedUrl)}`,
        extractHtml: (data: any) => typeof data === 'string' ? data : data.contents
      },
      {
        name: 'ThingProxy',
        url: `https://thingproxy.freeboard.io/fetch/${normalizedUrl}`,
        extractHtml: (data: any) => typeof data === 'string' ? data : data
      }
    ];

    let html: string | null = null;
    let lastError: Error | null = null;

    for (const proxy of proxies) {
      try {
        console.log(`📡 Trying ${proxy.name}...`);
        const response = await fetch(proxy.url, {
          method: 'GET',
          headers: {
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
          },
          signal: AbortSignal.timeout(10000) // 10 second timeout
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const contentType = response.headers.get('content-type') || '';
        let data: any;

        if (contentType.includes('application/json')) {
          data = await response.json();
        } else {
          data = await response.text();
        }

        html = proxy.extractHtml(data);

        if (html && html.trim().length > 0) {
          console.log(`✅ Successfully fetched HTML via ${proxy.name}`);
          break;
        } else {
          throw new Error('Empty HTML content received');
        }
      } catch (error) {
        console.warn(`⚠️ ${proxy.name} failed:`, error);
        lastError = error instanceof Error ? error : new Error(String(error));
        continue;
      }
    }

    if (!html) {
      throw lastError || new Error('All CORS proxies failed');
    }

    console.log('✅ Website HTML fetched successfully');
    
    // Parse HTML
    const parsed = parseHTML(html);
    
    // Extract intelligent insights
    const extracted = extractIntelligentInfo(parsed, html);
    
    const result: ScrapedWebsiteData = {
      success: true,
      url: normalizedUrl,
      metadata: parsed.metadata,
      content: parsed.content,
      structure: parsed.structure,
      extracted_info: extracted
    };
    
    console.log('✅ Website scraping completed successfully');
    console.log('📊 Extracted:', {
      features: extracted.product_features.length,
      valueProps: extracted.value_propositions.length,
      usps: extracted.unique_selling_points.length
    });
    
    return result;
    
  } catch (error) {
    console.error('❌ Website scraping failed:', error);
    return createEmptyResult(url, `Scraping failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Create empty result with error/warning
 */
function createEmptyResult(url: string, message: string): ScrapedWebsiteData {
  return {
    success: false,
    url: url,
    metadata: {},
    content: {
      headings: { h1: [], h2: [], h3: [] },
      paragraphs: [],
      links: { internal: [], external: [] },
      images: []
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
    error: message,
    warning: 'Website content could not be scraped. AI will use manual input only.'
  };
}

/**
 * Parse HTML content (browser-safe parsing)
 */
function parseHTML(html: string) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  
  // Extract metadata
  const metadata = {
    title: doc.querySelector('title')?.textContent?.trim() || undefined,
    description: doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || undefined,
    keywords: doc.querySelector('meta[name="keywords"]')?.getAttribute('content')?.split(',').map(k => k.trim()) || [],
    og_title: doc.querySelector('meta[property="og:title"]')?.getAttribute('content')?.trim() || undefined,
    og_description: doc.querySelector('meta[property="og:description"]')?.getAttribute('content')?.trim() || undefined,
    og_image: doc.querySelector('meta[property="og:image"]')?.getAttribute('content')?.trim() || undefined
  };
  
  // Extract headings
  const h1Elements = Array.from(doc.querySelectorAll('h1')).map(el => el.textContent?.trim() || '').filter(Boolean);
  const h2Elements = Array.from(doc.querySelectorAll('h2')).map(el => el.textContent?.trim() || '').filter(Boolean);
  const h3Elements = Array.from(doc.querySelectorAll('h3')).map(el => el.textContent?.trim() || '').filter(Boolean);
  
  // Extract paragraphs (limit to meaningful ones)
  const paragraphs = Array.from(doc.querySelectorAll('p'))
    .map(el => el.textContent?.trim() || '')
    .filter(text => text.length > 30 && text.length < 500) // Meaningful paragraphs
    .slice(0, 20); // Limit to first 20
  
  // Extract links
  const allLinks = Array.from(doc.querySelectorAll('a[href]'))
    .map(el => el.getAttribute('href') || '')
    .filter(Boolean);
  
  const baseUrl = new URL(doc.querySelector('base')?.getAttribute('href') || 'https://example.com');
  const internal: string[] = [];
  const external: string[] = [];
  
  allLinks.forEach(href => {
    try {
      const url = new URL(href, baseUrl);
      if (url.hostname === baseUrl.hostname) {
        internal.push(href);
      } else {
        external.push(href);
      }
    } catch (e) {
      // Invalid URL, skip
    }
  });
  
  // Extract images
  const images = Array.from(doc.querySelectorAll('img'))
    .map(img => ({
      src: img.getAttribute('src') || '',
      alt: img.getAttribute('alt') || ''
    }))
    .filter(img => img.src && img.src.length > 0)
    .slice(0, 10); // Limit to first 10
  
  // Detect site structure
  const structure = {
    hasNav: doc.querySelector('nav') !== null,
    hasFooter: doc.querySelector('footer') !== null,
    hasBlog: html.toLowerCase().includes('blog') || internal.some(link => link.includes('blog')),
    hasProducts: html.toLowerCase().includes('product') || internal.some(link => link.includes('product')),
    hasPricing: html.toLowerCase().includes('pricing') || internal.some(link => link.includes('pricing')),
    hasAbout: html.toLowerCase().includes('about') || internal.some(link => link.includes('about')),
    hasContact: html.toLowerCase().includes('contact') || internal.some(link => link.includes('contact'))
  };
  
  return {
    metadata,
    content: {
      headings: {
        h1: h1Elements,
        h2: h2Elements,
        h3: h3Elements
      },
      paragraphs,
      links: {
        internal: internal.slice(0, 20),
        external: external.slice(0, 10)
      },
      images
    },
    structure
  };
}

/**
 * Extract intelligent information from parsed content
 */
function extractIntelligentInfo(parsed: any, rawHtml: string) {
  const { headings, paragraphs } = parsed.content;
  const allText = [
    ...headings.h1,
    ...headings.h2,
    ...headings.h3,
    ...paragraphs
  ].join(' ').toLowerCase();
  
  // Extract product features (look for common patterns)
  const product_features: string[] = [];
  const featureKeywords = ['feature', 'capability', 'benefit', 'functionality', 'solution', 'tool', 'service'];
  
  headings.h2.forEach((h2: string) => {
    if (featureKeywords.some(kw => h2.toLowerCase().includes(kw))) {
      product_features.push(h2);
    }
  });
  
  headings.h3.forEach((h3: string) => {
    if (featureKeywords.some(kw => h3.toLowerCase().includes(kw))) {
      product_features.push(h3);
    }
  });
  
  // Extract value propositions (look for benefit-oriented language)
  const value_propositions: string[] = [];
  const valueKeywords = ['help', 'save', 'improve', 'increase', 'reduce', 'boost', 'enhance', 'simplify', 'automate'];
  
  paragraphs.forEach((para: string) => {
    if (valueKeywords.some(kw => para.toLowerCase().includes(kw))) {
      value_propositions.push(para.slice(0, 150)); // Truncate long paragraphs
    }
  });
  
  // Extract target audience hints
  const target_audience_hints: string[] = [];
  const audienceKeywords = ['for', 'ideal for', 'designed for', 'built for', 'teams', 'businesses', 'developers', 'marketers', 'founders'];
  
  [...headings.h2, ...paragraphs].forEach((text: string) => {
    audienceKeywords.forEach(kw => {
      if (text.toLowerCase().includes(kw)) {
        const snippet = text.slice(Math.max(0, text.toLowerCase().indexOf(kw) - 20), Math.min(text.length, text.toLowerCase().indexOf(kw) + 100));
        target_audience_hints.push(snippet.trim());
      }
    });
  });
  
  // Extract company mission (look for about/mission sections)
  let company_mission: string | undefined;
  const missionKeywords = ['mission', 'vision', 'purpose', 'why we', 'our goal'];
  
  paragraphs.forEach((para: string) => {
    if (!company_mission && missionKeywords.some(kw => para.toLowerCase().includes(kw))) {
      company_mission = para.slice(0, 200);
    }
  });
  
  // Extract unique selling points
  const unique_selling_points: string[] = [];
  const uspKeywords = ['unique', 'only', 'first', 'best', 'leading', 'unlike', 'different'];
  
  [...headings.h1, ...headings.h2, ...paragraphs].forEach((text: string) => {
    if (uspKeywords.some(kw => text.toLowerCase().includes(kw))) {
      unique_selling_points.push(text.slice(0, 150));
    }
  });
  
  return {
    product_features: product_features.slice(0, 10),
    value_propositions: value_propositions.slice(0, 5),
    target_audience_hints: target_audience_hints.slice(0, 5),
    company_mission,
    unique_selling_points: unique_selling_points.slice(0, 5)
  };
}

/**
 * Format scraped data for AI consumption
 */
export function formatScrapedDataForAI(scraped: ScrapedWebsiteData): string {
  if (!scraped.success) {
    return `⚠️ Website scraping failed: ${scraped.error}\nAI will use manual input only.`;
  }
  
  const parts: string[] = [];
  
  parts.push('=== SCRAPED WEBSITE CONTENT ===');
  parts.push('');
  
  // Metadata
  if (scraped.metadata.title) {
    parts.push(`Website Title: ${scraped.metadata.title}`);
  }
  if (scraped.metadata.description) {
    parts.push(`Meta Description: ${scraped.metadata.description}`);
  }
  
  // Main headings
  if (scraped.content.headings.h1.length > 0) {
    parts.push('');
    parts.push('Main Headlines (H1):');
    scraped.content.headings.h1.forEach(h => parts.push(`  • ${h}`));
  }
  
  // Key sections
  if (scraped.content.headings.h2.length > 0) {
    parts.push('');
    parts.push('Key Sections (H2):');
    scraped.content.headings.h2.slice(0, 8).forEach(h => parts.push(`  • ${h}`));
  }
  
  // Extracted intelligence
  parts.push('');
  parts.push('=== EXTRACTED INSIGHTS ===');
  parts.push('');
  
  if (scraped.extracted_info.product_features.length > 0) {
    parts.push('Product Features:');
    scraped.extracted_info.product_features.forEach(f => parts.push(`  • ${f}`));
    parts.push('');
  }
  
  if (scraped.extracted_info.value_propositions.length > 0) {
    parts.push('Value Propositions:');
    scraped.extracted_info.value_propositions.forEach(v => parts.push(`  • ${v}`));
    parts.push('');
  }
  
  if (scraped.extracted_info.unique_selling_points.length > 0) {
    parts.push('Unique Selling Points:');
    scraped.extracted_info.unique_selling_points.forEach(u => parts.push(`  • ${u}`));
    parts.push('');
  }
  
  if (scraped.extracted_info.company_mission) {
    parts.push(`Company Mission: ${scraped.extracted_info.company_mission}`);
    parts.push('');
  }
  
  if (scraped.extracted_info.target_audience_hints.length > 0) {
    parts.push('Target Audience Hints:');
    scraped.extracted_info.target_audience_hints.forEach(t => parts.push(`  • ${t}`));
    parts.push('');
  }
  
  // Site structure
  parts.push('Website Structure:');
  Object.entries(scraped.structure).forEach(([key, value]) => {
    if (value) {
      parts.push(`  ✓ Has ${key.replace('has', '').toLowerCase()}`);
    }
  });
  
  parts.push('');
  parts.push('=== END SCRAPED CONTENT ===');
  
  return parts.join('\n');
}
