/**
 * Website Scraper Service
 *
 * SECURITY FIX: This module now delegates ALL scraping to the secure backend API
 * instead of using public CORS proxies (cors-anywhere, allorigins, thingproxy)
 * which exposed the app to SSRF attacks, data interception, and CORS bypass abuse.
 *
 * The backend endpoint at /api/scrape-website includes:
 * - SSRF protection (private IP blocking)
 * - Proper error status codes
 * - Request timeouts
 * - CORS origin restrictions
 */

// Re-export the secure implementation as the primary interface
export { scrapeWebsiteSecure as scrapeWebsite, formatScrapedDataForAI } from './secureWebsiteScraperService';
export type { ScrapedWebsiteData } from './secureWebsiteScraperService';
