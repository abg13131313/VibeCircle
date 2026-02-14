/**
 * Secure Website Scraper Service
 * Uses backend API instead of public CORS proxies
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

const API_BASE_URL = process.env.NODE_ENV === 'production'
  ? '/api'
  : 'http://localhost:3000/api';

/**
 * Scrape website using secure backend API
 * No more public CORS proxies - all done server-side
 */
export async function scrapeWebsiteSecure(url: string): Promise<ScrapedWebsiteData> {
  console.log('🌐 Starting secure website scraping for:', url);

  if (!url || url.trim() === '') {
    return createEmptyResult(url, 'No URL provided');
  }

  try {
    const response = await fetch(`${API_BASE_URL}/scrape-website`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: url.trim() })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP ${response.status}`);
    }

    const data = await response.json();

    if (data.success) {
      console.log('✅ Website scraping completed successfully');
      console.log('📊 Extracted:', {
        features: data.extracted_info.product_features.length,
        valueProps: data.extracted_info.value_propositions.length,
        usps: data.extracted_info.unique_selling_points.length
      });
    } else {
      console.warn('⚠️ Scraping failed:', data.error);
    }

    return data;

  } catch (error) {
    console.error('❌ Secure website scraping failed:', error);
    return createEmptyResult(
      url,
      `Scraping failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Create empty result with error
 */
function createEmptyResult(url: string, message: string): ScrapedWebsiteData {
  return {
    success: false,
    url: url,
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
    error: message,
    warning: 'Website content could not be scraped. AI will use manual input only.'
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
