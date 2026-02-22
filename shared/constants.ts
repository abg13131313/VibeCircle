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
  /** Sprint 1: VOC agent output stored in Phase 1 outputs so Phase 2 agents can access it */
  [AgentID.VOICE_OF_CUSTOMER]: 'voc',
  [AgentID.POSITIONING]: 'positioning',
  [AgentID.MESSAGING]: 'messaging',
  [AgentID.NARRATIVE]: 'narrative',
  [AgentID.CAMPAIGN]: 'campaign',
  [AgentID.CONTENT]: 'content',
  [AgentID.COMMUNITY]: 'community',
  [AgentID.PERFORMANCE]: 'performance',
  /** Sprint 2: Content Quality Gate agent */
  [AgentID.CONTENT_QUALITY_GATE]: 'quality_gate',
  /**
   * Sprint 3: Image Art Director — replaces Visual Conceptor.
   * Produces a full CinematicBrief per image.
   */
  [AgentID.IMAGE_ART_DIRECTOR]: 'image_art_director',
  /**
   * Sprint 4: Psychological Architecture agent.
   * Produces a PsychologicalProfile: JTBD, identity map, villain, fear, moment of truth.
   */
  [AgentID.PSYCHOLOGICAL_ARCHITECTURE]: 'psychological_architecture',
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
  /** Sprint 1: VOC agent runs last in Phase 1 so competitor/audience outputs are available as context */
  AgentID.VOICE_OF_CUSTOMER,
  /** Sprint 4: Psychological Architecture runs after VOC so it can use verbatim customer quotes */
  AgentID.PSYCHOLOGICAL_ARCHITECTURE,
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
  /** Sprint 1: VOC agent searches Reddit/G2/Trustpilot for real customer language */
  AgentID.VOICE_OF_CUSTOMER,
  /** Sprint 4: Psychological Architecture — searches for JTBD research, buying-trigger studies */
  AgentID.PSYCHOLOGICAL_ARCHITECTURE,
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
// SPRINT 1 — CONTENT QUALITY CONSTANTS
// ============================================

/**
 * Banned phrases that signal generic, cliché marketing copy.
 * These are injected into every Phase 2-3 agent prompt as a hard prohibition.
 * Any output containing these phrases must be rewritten before delivery.
 */
export const BANNED_PHRASES: string[] = [
  // Generic value claims
  'game-changer',
  'game changer',
  'revolutionary',
  'world-class',
  'best-in-class',
  'cutting-edge',
  'state-of-the-art',
  'next-generation',
  'next gen',
  // Corporate buzzwords
  'innovative solution',
  'seamless experience',
  'seamlessly',
  'robust',
  'leverage',
  'synergy',
  'synergize',
  'holistic',
  'holistic approach',
  'paradigm shift',
  'thought leadership',
  'empower',
  'transformative',
  'disruptive',
  // Empty promises
  'unlock your potential',
  'take your business to the next level',
  'take it to the next level',
  'move the needle',
  'circle back',
  'at the end of the day',
  'in today\'s fast-paced world',
  'in today\'s competitive landscape',
  // Social media clichés
  'excited to announce',
  'thrilled to share',
  'passionate about',
  'we are excited',
  'I am excited',
  'happy to share',
  'proud to announce',
  // Vague superlatives
  'best in class',
  'industry-leading',
  'industry leading',
  'unmatched',
  'unparalleled',
  'unprecedented',
  'game changing',
  // Content clichés
  'in conclusion',
  'let\'s dive in',
  'let\'s dive deep',
  'dive into',
  'unpack',
  'double-click on',
  'circle back to',
];

// ============================================
// SPRINT 4 — PLATFORM SPECIALIST CONSTANTS
// ============================================

/**
 * The 6 mandatory hook formats for Twitter/X.
 * Every generated tweet MUST use one of these formats — never a generic opener.
 * Referenced in the Twitter specialist system instruction.
 */
export const TWITTER_HOOK_FORMATS: string[] = [
  'CONTRARIAN TAKE: "[Widely accepted belief in this category]. Here\'s why that\'s exactly wrong for [specific audience]."',
  'SPECIFIC FACT: "[Precise number or stat that surprises or reframes the conversation]. Most people never see this."',
  'BEFORE / AFTER: "Before [product/solution]: [vivid specific before state in under 10 words]. After: [vivid after state in under 10 words]."',
  'CURIOSITY GAP: "[Statement that is clearly incomplete — the missing piece is the payoff of the tweet]."',
  'NAME THE ENEMY: "[The specific villain / bad practice / broken system in this industry]. Everyone pretends it\'s fine."',
  'IDENTITY CHALLENGE: "If you still [specific outdated behaviour], you\'re not [the identity they want] yet."',
];

/**
 * Banned opening words/phrases for Twitter/X.
 * These openers signal lazy, generic content and are algorithmically suppressed.
 */
export const TWITTER_BANNED_OPENINGS: string[] = [
  'Thread:',
  'A thread:',
  '🧵 Thread',
  'Let me tell you',
  'So I was thinking',
  'Hot take:',
  'Unpopular opinion:',
  'Just dropping this here',
  'Quick reminder:',
  'Gentle reminder:',
  'Friendly reminder:',
  'Good morning',
  'Story time:',
  'Real talk:',
  'Important:',
  'PSA:',
  'Hey everyone',
  'I wanted to share',
  'Just wanted to',
];

/**
 * The 5 mandatory LinkedIn hook formats.
 * LinkedIn rewards personal narrative and specific numbers.
 * Generic openers ("I am excited to announce...") are penalised by the algorithm.
 */
export const LINKEDIN_HOOK_FORMATS: string[] = [
  'VULNERABILITY OPENER: "I [specific failure, mistake, or wrong assumption]. Here\'s what it cost me — and what I learned."',
  'SPECIFIC NUMBER OPENER: "[Exact number] [time period] ago, [specific action I took]. Here\'s what happened since."',
  'CONTRARIAN OBSERVATION: "Most [job title / industry] do [common behaviour]. I stopped [specific time ago]. Here\'s why — and what changed."',
  'THE CONFESSION: "I used to believe [specific wrong belief every professional in this industry holds]. I was wrong. This is what changed my mind."',
  'THE SPECIFIC MOMENT: "It was [specific situation / date / context] when I realised [specific, non-obvious insight]."',
];

/**
 * Platform-specific banned phrases for LinkedIn.
 * On top of the global BANNED_PHRASES list.
 */
export const LINKEDIN_BANNED_PHRASES: string[] = [
  'I am excited to announce',
  'I am thrilled to share',
  'I am proud to share',
  'Delighted to share',
  'Honored to be',
  'I am humbled',
  'Grateful for this opportunity',
  'Blessed to',
  'Excited for this journey',
  'Looking forward to this exciting',
  'The future is bright',
  'Big news',
  'Check out my latest',
  'Follow me for more',
  'Like and share',
  'Repost if you agree',
  'Drop a comment below',
  'What do you think?',
  'Thoughts?',
];

/**
 * Banned blog opening phrases — signals low-effort, template-written content
 * to both readers and search engines.
 */
export const BLOG_BANNED_OPENINGS: string[] = [
  'In today\'s digital age',
  'In the ever-changing landscape',
  'In today\'s fast-paced world',
  'Are you looking for',
  'Do you want to',
  'Have you ever wondered',
  'In this article, we will',
  'In this blog post',
  'In this comprehensive guide',
  'Welcome to our guide',
  'We all know that',
  'It\'s no secret that',
  'The world is changing',
  'Now more than ever',
  'Without further ado',
  'Let\'s get started',
  'So, you want to',
  'If you\'re reading this',
  'You\'ve come to the right place',
];

/**
 * Banned Instagram caption openers.
 * These patterns trigger low engagement because the algorithm and readers
 * recognise them as template-written content.
 */
export const INSTAGRAM_BANNED_OPENINGS: string[] = [
  'Did you know',
  'Fun fact:',
  'We are so excited',
  'We\'re excited to',
  'Check this out!',
  'Swipe to see',
  'Drop a 🔥 if',
  'Comment below!',
  'Tag a friend who',
  'Double tap if',
  'Just wanted to share',
  'Sharing some',
  'Repost if you agree',
  'New post alert',
  'ICYMI',
  'Happy [day of week]!',
  'Good morning!',
  'Wishing you a',
];

// ============================================
// SPRINT 4 — POSITIVE PLATFORM STRUCTURE CONSTANTS
// ============================================

/**
 * LinkedIn post structure — 4 narrative beats.
 * Every LinkedIn post must use this sequence.
 * Beat 1 MUST be a vulnerability hook (personal admission or failure — NOT an achievement announcement).
 */
export const LINKEDIN_STORY_BEATS: string[] = [
  'BEAT 1 — VULNERABILITY HOOK: Start with a personal admission, embarrassing mistake, or painful failure. NOT an achievement. NOT "excited to share." The reader must think "that\'s me" or "I\'ve been there."',
  'BEAT 2 — THE STAKES: What was at risk? Career, money, reputation, relationship, health? Be specific. "I almost lost a client" > "It was a difficult situation."',
  'BEAT 3 — THE UNEXPECTED INSIGHT: The thing you wish you\'d known. Must be counterintuitive — something a seasoned professional would not say in a keynote. Challenge a mainstream belief.',
  'BEAT 4 — DIRECT APPLICATION: One concrete, immediately actionable thing the reader can do with this insight. Not "reflect on your approach." A specific action.',
];

/**
 * Blog post SEO headline formula (Sprint 4).
 * Title must satisfy: [Primary Keyword] + [Power Word] + [Specific Number] + [Actionable Outcome].
 */
export const BLOG_HEADLINE_FORMULA =
  '[Primary Keyword]: [Power Word] [Specific Number] [Ways/Strategies/Mistakes/Steps] to [Specific Measurable Outcome]';

/**
 * Blog post contrarian opener requirement.
 * First paragraph must challenge the most common assumption held by the target audience,
 * backed by a specific statistic or named example.
 */
export const BLOG_CONTRARIAN_OPENER_RULE =
  'The opening paragraph must challenge the most widely-held assumption in this space. ' +
  'State the assumption, then immediately counter it with a specific number, named company, or dated example. ' +
  'Do not open with "In today\'s world" or any scene-setting platitude.';

/**
 * Instagram carousel structure — Sprint 4 overhaul.
 * Hook must work as a standalone visual slide (carousel cover).
 * Carousel > static for reach; Reels > both for new-audience discovery.
 */
export const INSTAGRAM_CAROUSEL_STRUCTURE: string[] = [
  'SLIDE 1 (COVER): Hook — 5 words max, must work as a standalone poster. The question or statement that forces a swipe. Test: would this stop a scroll if the image was blacked out?',
  'SLIDES 2-4 (TENSION): One point per slide. Short. Each slide ends with a micro-cliffhanger.',
  'SLIDES 5-7 (RESOLUTION): The payoff. Specific. Actionable. References at least 1 item from the Specificity Pack.',
  'SLIDE 8 (CTA): Save this / Share with someone who needs it / Comment [word] to get [resource]. Never "Follow for more."',
];

// ============================================
// SPRINT 3 — IMAGE QUALITY CONSTANTS
// ============================================

/**
 * Industry-specific visual clichés to avoid in every AI-generated image.
 * These are injected into every CinematicBrief as the negative prompt base.
 */
export const IMAGE_NEGATIVE_PROMPT_BASE =
  'text, words, letters, typography, watermark, signature, captions, speech bubbles, ' +
  'stock photo forced smile, fake laugh, cheesy thumbs up, awkward eye contact with camera, ' +
  'generic open-plan office, white boardroom, cheap desk background, ' +
  'posed handshake, fist bump, cheers with wine glasses, ' +
  'generic laptop prop, tablet in hand, smartphone held up, ' +
  'blurry, low quality, pixelated, overexposed, underexposed, ' +
  'deformed hands, extra fingers, distorted faces, anatomical errors, ' +
  'split image artifacts, watercolor bleed, oversaturated, neon glow clutter';

/**
 * Platform-specific image specifications.
 * Used by the Image Art Director to produce crop-safe briefs.
 */
export const PLATFORM_IMAGE_SPECS = {
  instagram_square: {
    platform: 'instagram_square' as const,
    dimensions: '1080x1080px',
    aspect_ratio: '1:1',
    safe_zone: 'Keep key subjects and text within the central 80% (864x864px). Avoid edges.',
    text_placement_note: 'Mobile feed crops aggressively. Keep face or focal point between 20-80% vertically.',
  },
  instagram_portrait: {
    platform: 'instagram_portrait' as const,
    dimensions: '1080x1350px',
    aspect_ratio: '4:5',
    safe_zone: 'Safe zone: central 1080x960px. Top and bottom 195px may be cut in grid view.',
    text_placement_note: 'Preferred format — more real estate. Hooks perform best in top third.',
  },
  linkedin_banner: {
    platform: 'linkedin_banner' as const,
    dimensions: '1200x627px',
    aspect_ratio: '1.91:1',
    safe_zone: 'Keep essential elements within central 800x500px. Left 40% may be overlaid by profile photo.',
    text_placement_note: 'Right side gets more visibility. Avoid text in bottom 80px (mobile crop).',
  },
  twitter_header: {
    platform: 'twitter_header' as const,
    dimensions: '1500x500px',
    aspect_ratio: '3:1',
    safe_zone: 'Safe zone: central 1200x420px. Profile photo overlaps bottom-left corner on desktop.',
    text_placement_note: 'Mobile shows a center-cropped 600x200px. Keep critical content centered.',
  },
};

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
