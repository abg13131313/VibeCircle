/**
 * Shared Constants
 * Single source of truth for agent key mappings, phase definitions, and config
 */

import { AgentID } from '../types';

// ============================================
// AGENT KEY MAPPINGS
// ============================================

/** Maps AgentID enum values to short output keys used in phase outputs */
export const AGENT_KEY_MAP: Record<string, string> = {
  [AgentID.PRODUCT_INTELLIGENCE]: 'product_intelligence',
  [AgentID.MARKET_INTEL]: 'market_intel',
  [AgentID.COMPETITOR_ANALYSIS]: 'competitor',
  [AgentID.AUDIENCE_DISCOVERY]: 'audience',
  [AgentID.CHANNEL_INTEL]: 'channel',
  [AgentID.TREND_DETECTION]: 'trend',
  [AgentID.POSITIONING]: 'positioning',
  [AgentID.MESSAGING]: 'messaging',
  [AgentID.NARRATIVE]: 'narrative',
  [AgentID.CAMPAIGN]: 'campaign',
  [AgentID.CONTENT]: 'content',
  [AgentID.COMMUNITY]: 'community',
  [AgentID.PERFORMANCE]: 'performance',
};

/** Reverse mapping: short key → AgentID */
export const KEY_TO_AGENT_ID: Record<string, string> = Object.fromEntries(
  Object.entries(AGENT_KEY_MAP).map(([agentId, key]) => [key, agentId])
);

// ============================================
// PHASE DEFINITIONS
// ============================================

export const PHASE_1_AGENT_IDS = [
  AgentID.MARKET_INTEL,
  AgentID.COMPETITOR_ANALYSIS,
  AgentID.AUDIENCE_DISCOVERY,
  AgentID.CHANNEL_INTEL,
  AgentID.TREND_DETECTION,
] as const;

export const PHASE_2_AGENT_IDS = [
  AgentID.POSITIONING,
  AgentID.MESSAGING,
  AgentID.NARRATIVE,
  AgentID.CAMPAIGN,
] as const;

export const PHASE_3_AGENT_IDS = [
  AgentID.CONTENT,
  AgentID.COMMUNITY,
  AgentID.PERFORMANCE,
] as const;

export const PHASE_1_KEYS = PHASE_1_AGENT_IDS.map(id => AGENT_KEY_MAP[id]);
export const PHASE_2_KEYS = PHASE_2_AGENT_IDS.map(id => AGENT_KEY_MAP[id]);
export const PHASE_3_KEYS = PHASE_3_AGENT_IDS.map(id => AGENT_KEY_MAP[id]);

/** Agents that require Google Search grounding */
export const SEARCH_GROUNDED_AGENTS = new Set([
  AgentID.PRODUCT_INTELLIGENCE,
  AgentID.MARKET_INTEL,
  AgentID.COMPETITOR_ANALYSIS,
  AgentID.AUDIENCE_DISCOVERY,
  AgentID.TREND_DETECTION,
]);

// ============================================
// API CONFIGURATION
// ============================================

/** Default Gemini model for agent calls */
export const DEFAULT_GEMINI_MODEL = 'gemini-2.0-flash';

/** Delay between sequential agent calls to avoid rate limiting (ms) */
export const AGENT_RATE_LIMIT_DELAY_MS = 2000;

/** Delay between Phase 1 agents (longer due to search grounding) */
export const PHASE_1_RATE_LIMIT_DELAY_MS = 5000;

/** Maximum retry attempts for transient errors */
export const MAX_RETRY_ATTEMPTS = 5;

// ============================================
// ENVIRONMENT HELPERS
// ============================================

/** Returns true when running in production (Vercel, etc.) */
export const isProduction = (): boolean =>
  typeof import.meta !== 'undefined' &&
  import.meta.env?.MODE === 'production';

/** Safe logger that suppresses debug messages in production */
export const logger = {
  debug: (...args: any[]) => {
    if (!isProduction()) {
      console.log(...args);
    }
  },
  info: (...args: any[]) => {
    console.log(...args);
  },
  warn: (...args: any[]) => {
    console.warn(...args);
  },
  error: (...args: any[]) => {
    console.error(...args);
  },
};
