
import { GoogleGenAI, Type } from "@google/genai";
import { AgentID, SharedState } from "../types";
import { extractJSON, validateAgentResponse } from "../shared/jsonUtils";
import {
  DEFAULT_GEMINI_MODEL,
  SEARCH_GROUNDED_AGENTS,
  BANNED_PHRASES,
  IMAGE_NEGATIVE_PROMPT_BASE,
  PLATFORM_IMAGE_SPECS,
  TWITTER_HOOK_FORMATS,
  TWITTER_BANNED_OPENINGS,
  LINKEDIN_HOOK_FORMATS,
  LINKEDIN_BANNED_PHRASES,
  BLOG_BANNED_OPENINGS,
  INSTAGRAM_BANNED_OPENINGS,
  logger,
} from "../shared/constants";

/**
 * Emit a generation status event so the UI can show real-time progress.
 * App.tsx listens for 'app:generation-status' to update the status banner.
 */
export function emitGenerationStatus(message: string, type: 'info' | 'warning' | 'error' = 'info') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('app:generation-status', { detail: { message, type } }));
  }
}

/**
 * Call the secure backend Gemini proxy instead of hitting the API directly.
 * The API key NEVER leaves the server — only prompts travel over the wire.
 */
async function callGeminiBackend(
  prompt: string,
  systemInstruction: string,
  model: string = 'gemini-2.0-flash',
  responseMimeType: string = 'application/json'
): Promise<{ text: string }> {
  const response = await fetch('/api/generate-content', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, systemInstruction, model, responseMimeType }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
    const error: any = new Error(err.error || `Backend API call failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  const data = await response.json().catch(() => {
    throw new Error('Backend returned a non-JSON response – please try again.');
  });
  return { text: data.text || '' };
}

/**
 * @deprecated The Gemini API key must NOT be exposed to the browser.
 * All content generation now routes through /api/generate-content (callGeminiBackend).
 * This function is kept only for legacy orchestration agents that haven't been migrated yet.
 */
function getApiKey(): string {
  const key = import.meta.env.VITE_GEMINI_API_KEY;
  if (!key) {
    throw new Error(
      'GEMINI API key is not configured. ' +
      'Set VITE_GEMINI_API_KEY in .env.local for development, ' +
      'or use the secure backend API for production.'
    );
  }
  if (import.meta.env.MODE === 'production') {
    logger.warn(
      'SECURITY WARNING: Gemini API key exposed in browser bundle. ' +
      'All platform content generators have been migrated to /api/generate-content. ' +
      'Remaining legacy orchestration calls should be migrated to /api/generate-agent.'
    );
  }
  return key;
}

/**
 * Helper to sleep for exponential backoff
 */
export const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Global cancellation token.
 * App.tsx sets `cancelToken.cancelled = true` when the user switches brands
 * so that in-flight retry waits are aborted promptly.
 * Reset to false at the start of each new orchestration run.
 */
export const cancelToken = { cancelled: false };

/**
 * Extract text from a PDF using Gemini's multimodal capability.
 * @param base64Data - The raw base64 content of the PDF (without the data: prefix).
 * @returns Extracted text as a string.
 */
export async function extractTextFromPDF(base64Data: string): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const response = await ai.models.generateContent({
    model: DEFAULT_GEMINI_MODEL,
    contents: [{
      role: 'user',
      parts: [
        { inlineData: { data: base64Data, mimeType: 'application/pdf' } },
        { text: 'Extract all text from this document. Preserve headings, bullet points, and paragraph structure as plain text. Return only the extracted text with no additional commentary, preamble, or formatting markers.' }
      ]
    }],
    config: { temperature: 0.1 }
  });
  return response.text ?? '';
}

// extractJSON and validateAgentResponse are imported from shared/jsonUtils.ts

export const getSingleDayContentPrompt = (
  dayNumber: number,
  previousDays: any[],
  selectedTone: any,
  strategyContext: any,
  styleReference?: import('../types').StyleReference | null
) => {
  // Extract comprehensive strategy details from final plan (which consolidates Phase 1, 2, 3)
  const positioning = strategyContext?.positioning || strategyContext?.strategic_marketing_plan?.positioning;
  const messaging = strategyContext?.messaging || strategyContext?.strategic_marketing_plan?.messaging;
  const contentStrategy = strategyContext?.content || strategyContext?.strategic_marketing_plan?.content_strategy;
  const audience = strategyContext?.audience || strategyContext?.strategic_marketing_plan?.target_audience;
  const campaignPlan = strategyContext?.campaign || strategyContext?.strategic_marketing_plan?.campaign_roadmap;

  return {
    systemInstruction: `You are an expert content strategist creating Day ${dayNumber} content for a Week 1 social media execution plan.

COMPREHENSIVE STRATEGY CONTEXT:
=================================

BRAND TONE & VOICE:
${JSON.stringify(selectedTone, null, 2)}

POSITIONING STRATEGY (Phase 2):
- Unique Value Proposition: ${positioning?.unique_value_proposition || positioning?.value_proposition || 'Not specified'}
- Brand Promise: ${positioning?.brand_promise || 'Not specified'}
- Market Position: ${positioning?.market_position || 'Not specified'}

MESSAGING FRAMEWORK (Phase 2):
- Key Messages: ${JSON.stringify(messaging?.key_messages || messaging?.primary_messages || [])}
- Core Pillars: ${JSON.stringify(messaging?.content_pillars || messaging?.messaging_pillars || [])}

CONTENT STRATEGY (Phase 3):
- Content Pillars: ${JSON.stringify(contentStrategy?.content_pillars || [])}
- Topic Themes: ${JSON.stringify(contentStrategy?.topic_suggestions || contentStrategy?.themes || [])}

TARGET AUDIENCE (Phase 1):
- Primary Audience: ${JSON.stringify(audience?.primary_segment || audience?.target_segments || 'General audience')}
- Pain Points: ${JSON.stringify(audience?.pain_points || [])}
- Goals & Aspirations: ${JSON.stringify(audience?.goals || audience?.aspirations || [])}

CAMPAIGN ROADMAP (Phase 2):
- Week 1 Theme: ${campaignPlan?.week_1?.theme || campaignPlan?.phases?.[0]?.theme || 'Introduction & Awareness'}
- Week 1 Objectives: ${JSON.stringify(campaignPlan?.week_1?.objectives || campaignPlan?.phases?.[0]?.goals || [])}

${styleReference && styleReference.starred_post_count > 0 ? `
STYLE REFERENCE — VOICE PATTERNS FROM STARRED POSTS (mandatory):
=================================================================
The user starred ${styleReference.starred_post_count} posts. Replicate these patterns exactly.

STYLE GUIDE: ${styleReference.current_style_guide || 'Not yet generated'}

VOICE PATTERNS TO REPLICATE:
${(styleReference.common_voice_patterns ?? []).map((p: string, i: number) => `  ${i + 1}. ${p}`).join('\n') || '  Not yet extracted'}

DOMINANT HOOK STYLE: ${styleReference.hook_style}

TONE: ${(styleReference.tone_descriptors ?? []).map((t: string) => t).join(' | ') || 'Default brand tone'}

${(styleReference.avoid_patterns ?? []).length > 0 ? `AVOID THESE PATTERNS (from flagged posts):
${styleReference.avoid_patterns.map((p: string, i: number) => `  🚫 ${i + 1}. ${p}`).join('\n')}` : ''}

${styleReference.raw_feedback ? `USER'S NOTES: "${styleReference.raw_feedback}"` : ''}
=================================================================
` : ''}
PREVIOUS DAYS' CONTENT:
${previousDays.length > 0 ? JSON.stringify(previousDays, null, 2) : 'This is Day 1, no previous days yet.'}

NUMBER OF DAYS ALREADY CREATED: ${previousDays.length}

=================================

YOUR MISSION:
Create engaging, strategic content for Day ${dayNumber} that:
1. Builds on the momentum from previous days (if any)
2. Aligns with the Week 1 theme and objectives from the campaign roadmap
3. Addresses specific target audience pain points and goals
4. Uses key messages and content pillars from the messaging framework
5. Reinforces the unique value proposition and brand promise
6. Maintains the selected brand tone and voice consistently
7. Provides variety in content format and messaging (avoid repetition)
8. Feels orchestrated and part of a cohesive marketing strategy
9. Delivers real value to the audience

IMPORTANT: Even if Day 1 and Day 5 content are generated separately (not sequentially), they should still feel cohesive and aligned with the same overarching strategy outlined above. Each piece of content should contribute to the campaign's Week 1 objectives.

STRICT OUTPUT FORMAT - Return valid JSON only:
{
  "day_number": ${dayNumber},
  "date": "Day ${dayNumber}",
  "platform": "Instagram",
  "content_type": "Carousel Post",
  "topic": "The main theme or subject of this post",
  "hook": "A compelling opening line that stops the scroll",
  "body": "The main content body (2-4 engaging sentences that deliver value)",
  "cta": "Clear call-to-action that drives engagement or conversion",
  "hashtags": ["relevant", "targeted", "hashtags"],
  "notes": "Quick tips for the content creator on how to execute this"
}`,
    prompt: `Create Day ${dayNumber} content. Make it compelling, strategic, and different from previous days. Focus on providing real value while maintaining the brand voice and advancing the Week 1 campaign objectives.`
  };
};

export const get360RoadmapPrompt = (strategy: any, selectedTone: any) => ({
  systemInstruction: `You are a strategic marketing advisor creating a comprehensive 360° content roadmap.

STRATEGY CONTEXT:
${JSON.stringify(strategy)}

BRAND TONE:
${JSON.stringify(selectedTone)}

Create a strategic roadmap that recommends what content to create across all marketing channels. For EACH channel, provide:
- Why this channel matters for this business
- Priority level (high/medium/low)
- Specific content suggestions (topics, not full content)
- Estimated time to create

CHANNELS TO COVER:

OWNED MEDIA:
1. Blog Content (SEO pillar posts + weekly calendar)
2. Email Marketing (welcome, nurture, launch sequences)
3. Landing Pages (main product, lead magnet, demo pages)
4. Website Copy (homepage, about, FAQ)
5. Lead Magnets (guides, templates, checklists)

PAID MEDIA:
1. Google Ads (search campaigns)
2. Meta Ads (Facebook/Instagram campaigns)
3. YouTube Ads (video ad scripts)

SOCIAL MEDIA:
1. Instagram (extend Week 1 to full month calendar + daily posting schedule + stories + reels + month 1-3 themes)
2. LinkedIn (thought leadership posts - 3x per week)
3. Twitter/X (threads and daily content - weekdays only)
4. YouTube (video scripts and shorts - weekly)

LIFECYCLE:
1. Onboarding Flow (email + in-app)
2. Retention Campaigns
3. Upsell Strategy

EARNED MEDIA:
1. PR Angles & Pitches
2. Case Studies
3. Review Strategy

MEASUREMENT:
1. Analytics Framework (KPIs, tracking, reporting)

Return JSON with this structure:
{
  "owned_media": [
    {
      "channel_name": "Blog Content",
      "icon": "📝",
      "priority": "high",
      "purpose": "SEO traffic and thought leadership",
      "why_this_channel": "Explain why this matters for this business...",
      "content_suggestions": [
        {
          "type": "SEO Pillar Post",
          "topic": "Specific topic idea",
          "description": "What this covers and why it matters"
        }
      ],
      "estimated_time": "2-3 hours per post",
      "status": "not_started"
    }
  ],
  "paid_media": [...],
  "social_media": [...],
  "lifecycle": [...],
  "earned_media": [...],
  "measurement": {
    "channel_name": "Analytics Framework",
    "icon": "📊",
    "priority": "high",
    "purpose": "Track and measure campaign performance",
    "why_this_channel": "Explain measurement strategy...",
    "content_suggestions": [
      {
        "type": "KPI Dashboard",
        "topic": "Specific metrics to track",
        "description": "What to measure and why"
      }
    ],
    "estimated_time": "2-3 hours",
    "status": "not_started"
  }
}

Focus on RELEVANCE - only recommend channels that make sense for this business stage and target audience.`,
  prompt: 'Generate a comprehensive 360° content strategy roadmap with specific, actionable recommendations for each channel.'
});

/**
 * Executes a function with retry logic for transient 503/UNAVAILABLE or 429/QUOTA errors.
 * Uses exponential backoff with jitter. 429 (rate-limit) errors get longer waits.
 */
async function withRetry<T>(fn: () => Promise<T>, maxRetries = 5): Promise<T> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;

      const errorMessage = (error?.message || '').toLowerCase();
      const status = error?.status ?? error?.code ?? 0;

      // 404 / not-found is permanent — do not retry
      const isPermanent =
        status === 404 ||
        errorMessage.includes('404') ||
        errorMessage.includes('not found');

      if (isPermanent) {
        console.error('[Gemini] Permanent error – not retrying:', error?.message);
        throw error;
      }

      // Classify transient errors
      const is429 =
        status === 429 ||
        errorMessage.includes('429') ||
        errorMessage.includes('resource_exhausted') ||
        errorMessage.includes('resource has been exhausted') ||
        errorMessage.includes('quota') ||
        errorMessage.includes('rate limit');

      const isTransient =
        is429 ||
        status === 503 ||
        errorMessage.includes('503') ||
        errorMessage.includes('unavailable') ||
        errorMessage.includes('no valid json found') ||
        errorMessage.includes('invalid json response') ||
        errorMessage.includes('control character') ||
        errorMessage.includes('json at position') ||
        errorMessage.includes('bad escape') ||
        errorMessage.includes('unexpected token') ||
        errorMessage.includes('unterminated string');

      if (isTransient && i < maxRetries - 1) {
        // 429 → start with a longer base wait (15 s) to let quota refill
        // other transient → shorter base (3 s)
        const baseMs = is429 ? 15000 : 3000;
        const backoffTime = Math.min(baseMs * Math.pow(2, i) + Math.random() * 5000, 120000);
        const waitSec = Math.round(backoffTime / 1000);
        const retryMsg = is429
          ? `Rate limited — retrying in ${waitSec}s... (attempt ${i + 1}/${maxRetries})`
          : `Temporary error — retrying in ${waitSec}s... (attempt ${i + 1}/${maxRetries})`;
        console.warn(`[Gemini] Attempt ${i + 1}/${maxRetries} failed${is429 ? ' (rate-limited)' : ''} — retrying in ${waitSec}s`);
        emitGenerationStatus(retryMsg, is429 ? 'warning' : 'info');
        // Sleep in 500ms chunks so cancellation is detected promptly
        const chunkMs = 500;
        let elapsed = 0;
        while (elapsed < backoffTime) {
          if (cancelToken.cancelled) {
            console.log('[Gemini] Retry cancelled – brand switched');
            throw new Error('ANALYSIS_CANCELLED: retry interrupted');
          }
          await sleep(Math.min(chunkMs, backoffTime - elapsed));
          elapsed += chunkMs;
        }
        continue;
      }

      console.error(`[Gemini] Attempt ${i + 1}/${maxRetries} failed – giving up:`, error?.message);
      throw error;
    }
  }
  throw lastError;
}

/**
 * Sprint 4: Render the PsychologicalProfile as a formatted prompt block.
 * Injected into every Phase 2-3 agent prompt so all content is grounded in
 * the Four Forces buyer psychology (push, pull, anxiety, habit), JTBD, and
 * identity transformation framework.
 * Returns empty string if no profile has been generated yet.
 */
export function buildPsychProfile(state: SharedState): string {
  // Check direct field first, fall back to phase_1_outputs key for backward compat
  const psych = state.psychological_profile ?? (state.phase_1_outputs as any)?.psych_architecture ?? (state.phase_1_outputs as any)?.psychological_architecture;
  if (!psych) return '';

  return `
════════════════════════════════════════════════════════════════
PSYCHOLOGICAL ARCHITECTURE — MANDATORY BUYER PSYCHOLOGY CONTEXT
════════════════════════════════════════════════════════════════
Apply this psychology to every piece of content. Do not describe these forces —
USE them. Each post should activate one push force, one pull force, or eliminate
one anxiety force. Readers should feel understood before they feel sold to.

JOBS TO BE DONE:
  Functional: "${psych.jobs_to_be_done?.functional_job ?? ''}"
  Emotional:  "${psych.jobs_to_be_done?.emotional_job ?? ''}"
  Social:     "${psych.jobs_to_be_done?.social_job ?? ''}"

IDENTITY TRANSFORMATION:
  FROM: "${psych.identity_transformation_map?.from_identity ?? ''}"
  TO:   "${psych.identity_transformation_map?.to_identity ?? ''}"
  MOMENT: "${psych.identity_transformation_map?.transformation_moment ?? ''}"
  STATEMENT: "${psych.identity_transformation_map?.identity_statement ?? ''}"

THE VILLAIN: "${psych.the_villain ?? ''}"
THE FEAR: "${psych.the_fear ?? ''}"
THE MOMENT OF TRUTH: "${psych.the_moment_of_truth ?? psych.moment_of_truth ?? ''}"

PUSH FORCES (what makes them leave the status quo):
${(psych.push_forces ?? []).map((f: string, i: number) => `  ${i + 1}. ${f}`).join('\n') || '  Not yet determined'}

PULL FORCES (what draws them to this product):
${(psych.pull_forces ?? []).map((f: string, i: number) => `  ${i + 1}. ${f}`).join('\n') || '  Not yet determined'}

ANXIETY FORCES (doubts to eliminate):
${(psych.anxiety_forces ?? []).map((f: string, i: number) => `  ${i + 1}. ${f}`).join('\n') || '  Not yet determined'}

HABIT FORCES (status-quo competition):
${(psych.habit_forces ?? []).map((f: string, i: number) => `  ${i + 1}. ${f}`).join('\n') || '  Not yet determined'}

CONTENT FRAMES:
  Awareness:     "${psych.content_frames?.for_awareness ?? ''}"
  Consideration: "${psych.content_frames?.for_consideration ?? ''}"
  Decision:      "${psych.content_frames?.for_decision ?? ''}"
════════════════════════════════════════════════════════════════
`;
}

/**
 * Sprint 1: Build the Specificity Pack from Phase 0 and Phase 1 outputs.
 * Injected into every Phase 2-3 agent prompt to force specific, brand-unique
 * content instead of generic clichés.
 */
export function buildSpecificityPack(state: SharedState): string {
  const intel = state.product_intelligence;
  const voc = state.phase_1_outputs?.voc as
    | { verbatim_quotes?: string[]; top_phrases_for_content?: string[] }
    | undefined;
  const competitor = state.phase_1_outputs?.competitor as
    | { direct_competitors?: Array<{ name: string; specific_weakness_to_exploit?: string }> }
    | undefined;

  const verbatimQuotes =
    voc?.top_phrases_for_content?.slice(0, 5) ??
    voc?.verbatim_quotes?.slice(0, 5) ??
    intel?.target_customer_language?.slice(0, 5) ??
    [];

  const topCompetitor = competitor?.direct_competitors?.[0];
  const competitorWeakness =
    topCompetitor?.specific_weakness_to_exploit ??
    `The specific gap in ${topCompetitor?.name ?? 'the leading competitor'} that remains unaddressed`;

  const enemy = intel?.the_enemy ?? 'Not yet determined — infer from intake data';
  const before = intel?.the_before ?? 'Not yet determined — infer from intake data';
  const after = intel?.the_after ?? 'Not yet determined — infer from intake data';
  const contrarian = intel?.contrarian_claim ?? 'Not yet determined — infer from intake data';
  const numbers = intel?.specific_numbers ?? [];
  const transformation = intel?.identity_transformation ?? 'Not yet determined — infer from intake data';

  // Sprint 2: Checkpoint 3 feedback — starred messages become mandatory constraints,
  // flagged messages become banned angles injected alongside the standard banned phrases.
  const cp3 = state.checkpoint_feedback?.checkpoint_3;
  const bannedAngles: string[] = cp3?.flagged_messages ?? [];
  const mandatoryMessages: string[] = cp3?.starred_messages ?? [];
  const missingNote = cp3?.missing_message_note;

  return `
════════════════════════════════════════════════════════════════
SPECIFICITY PACK — MANDATORY CONTEXT FOR THIS AGENT
════════════════════════════════════════════════════════════════
You MUST reference at least 2 items from this pack in your output.
Generic content that could apply to any brand in this category is
unacceptable. Every claim must be ownable by THIS brand only.

VERBATIM CUSTOMER QUOTES (use these exact phrases — do not paraphrase):
${verbatimQuotes.length > 0 ? verbatimQuotes.map((q: string, i: number) => `  ${i + 1}. "${q}"`).join('\n') : '  (VOC research not yet run — infer likely customer language from intake data)'}

THE ENEMY (the specific thing this product replaces — name it exactly):
  "${enemy}"

THE BEFORE (life without this product — vivid, specific, visceral):
  "${before}"

THE AFTER (the transformation — what they can do now that they couldn't before):
  "${after}"

THE CONTRARIAN CLAIM (what this brand believes that most of the category disagrees with):
  "${contrarian}"

SPECIFIC NUMBERS (use these only — never fabricate statistics):
${numbers.length > 0 ? numbers.map((n: string, i: number) => `  ${i + 1}. ${n}`).join('\n') : '  (No verified numbers found — do not invent statistics)'}

COMPETITOR WEAKNESS TO EXPLOIT (the one gap we own):
  "${competitorWeakness}"

IDENTITY TRANSFORMATION (the customer goes from → to):
  "${transformation}"
${mandatoryMessages.length > 0 ? `
MANDATORY MESSAGE ANGLES (user starred these — include them in your output):
${mandatoryMessages.map((m: string, i: number) => `  ✅ ${i + 1}. "${m}"`).join('\n')}
` : ''}${missingNote ? `
MISSING ANGLE TO ADD (user noted this gap):
  💡 "${missingNote}"
` : ''}${bannedAngles.length > 0 ? `
BANNED ANGLES — USER FLAGGED THESE (never use them):
${bannedAngles.map((a: string, i: number) => `  🚫 ${i + 1}. "${a}"`).join('\n')}
` : ''}
BANNED PHRASES (if any of these appear in your output, rewrite that section):
${BANNED_PHRASES.map((p: string) => `  ❌ "${p}"`).join('\n')}
════════════════════════════════════════════════════════════════
${buildFeedbackMemoryBlock(state)}`;
}

/**
 * Sprint 2: Content Quality Gate
 * Evaluates a piece of content against the quality rubric.
 * Score < 7 triggers an automatic rewrite.
 * Returns a ContentQualityScore object.
 */
export async function runContentQualityGate(
  content: string,
  contentLabel: string,
  state: SharedState
): Promise<{ score: number; passed: boolean; bannedPhrasesFound: string[]; rewrittenContent?: string; notes: string }> {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const model = DEFAULT_GEMINI_MODEL;

  const detectedBannedPhrases = BANNED_PHRASES.filter(p =>
    content.toLowerCase().includes(p.toLowerCase())
  );

  const cp3 = state.checkpoint_feedback?.checkpoint_3;
  const bannedAngles: string[] = cp3?.flagged_messages ?? [];
  const productContext = state.product_intelligence?.product_name ?? state.user_input?.product?.name ?? 'the product';
  const category = state.user_input?.business?.industry ?? 'this category';

  const systemInstruction = `You are a Content Quality Director at a world-class creative agency. Your job is to prevent generic, cliché, or industry-standard copy from reaching the client.

QUALITY RUBRIC (score 1-10):
- 10: Could only have been written for THIS brand. References specific customer language, specific numbers, specific competitor context.
- 7-9: Mostly specific. One or two lines could be made more ownable.
- 5-6: Generic in places. A competitor could say this with minimal edits.
- 3-4: Mostly generic. Sounds like every other brand in the category.
- 1-2: Pure cliché. Could be from a marketing template.

THE 4 TESTS (apply each):
1. BANNED PHRASE SCAN: Does the content contain any of these phrases? ${BANNED_PHRASES.slice(0, 15).map(p => `"${p}"`).join(', ')}... (full list in input)
2. SPECIFICITY TEST: Could any competitor in ${category} say this word-for-word without it feeling inauthentic to them? If yes → fail.
3. HOOK TEST: Would this hook stop a scroll? Rate honestly — if the first line feels expected, it fails.
4. EYE-ROLL TEST: Is there anything in here that would make a smart, cynical person roll their eyes? If yes → fail that section.

SCORING: Average the 4 tests. If banned phrases are found, automatically deduct 2 points per phrase.

If score < 7: Rewrite the content fixing every failed test. The rewrite must be better — more specific, more hooky, more ownable. Never make it longer — make it sharper.

Return ONLY valid JSON:
{
  "score": <number 1-10>,
  "passed": <true if score >= 7>,
  "banned_phrases_found": ["phrase1", "phrase2"],
  "specificity_test": "pass" or "fail",
  "hook_test": "pass" or "fail",
  "eye_roll_test": "pass" or "fail",
  "rewrite_needed": <true if score < 7>,
  "rewritten_content": "<rewritten version if needed, else null>",
  "rewrite_notes": "What was wrong and what was changed in the rewrite"
}`;

  const prompt = `Evaluate this ${contentLabel} for quality. Product: ${productContext}.

CONTENT TO EVALUATE:
${content}

FULL BANNED PHRASES LIST:
${BANNED_PHRASES.map(p => `"${p}"`).join(', ')}

BANNED ANGLES (user flagged — must not appear):
${bannedAngles.length > 0 ? bannedAngles.map(a => `"${a}"`).join(', ') : 'None yet'}

ALREADY DETECTED BANNED PHRASES (for reference):
${detectedBannedPhrases.length > 0 ? detectedBannedPhrases.join(', ') : 'None detected by pre-scan'}

Return ONLY valid JSON.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.3,
      },
    });

    const result = extractJSON(response.text || '{}');
    return {
      score: result.score ?? 5,
      passed: result.passed ?? (result.score >= 7),
      bannedPhrasesFound: result.banned_phrases_found ?? detectedBannedPhrases,
      rewrittenContent: result.rewrite_needed ? result.rewritten_content : undefined,
      notes: result.rewrite_notes ?? '',
    };
  } catch (e) {
    logger.warn('[QualityGate] Failed to evaluate content, returning pass:', e);
    return { score: 7, passed: true, bannedPhrasesFound: detectedBannedPhrases, notes: 'Quality gate skipped due to API error' };
  }
}

/**
 * Sprint 3: Image Art Director
 * Generates an array of CinematicBrief objects — one per post — using the full
 * Wieden+Kennedy Creative Director persona. The selected visual direction from
 * Checkpoint 5 is injected into every brief so all images share a unified art direction.
 *
 * @param posts  - Array of daily content posts to brief (from execution_layer.daily_content)
 * @param state  - SharedState (for product_intelligence, positioning, cp5 direction)
 * @returns      - Array of CinematicBrief objects
 */
export async function generateCinematicBriefs(
  posts: any[],
  state: SharedState
): Promise<import('../types').CinematicBrief[]> {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const model = DEFAULT_GEMINI_MODEL;

  const cp5 = state.checkpoint_feedback?.checkpoint_5;
  const selectedDirection = cp5?.selected_concept;

  const systemInstruction = `You are the IMAGE ART DIRECTOR at Wieden+Kennedy. You have directed campaigns for Nike, Old Spice, and Apple. You do not describe images — you write director's briefs that any photographer or AI model can execute without a briefing call.

STANDARD: Every image you brief must be immediately distinguishable from any other brand in the category. Generic is a career-ending failure. "Professional person at laptop" is not a brief — it is an insult.

${selectedDirection
  ? `VISUAL DIRECTION APPROVED BY CLIENT — Checkpoint 5:
Name: "${selectedDirection.name}"
Mood: ${selectedDirection.mood_word}
Description: ${selectedDirection.description}
Colour palette: ${selectedDirection.hex_palette?.join(', ')}
Reference: ${selectedDirection.photographer_reference ?? 'N/A'}
Sample scene: ${selectedDirection.sample_scene}

Every brief MUST honour this direction. The palette, mood, and compositional feel must be consistent across all images.`
  : `No visual direction was selected at Checkpoint 5. Choose "Bold & Direct" (dark, high-contrast) as the default direction and document your choice in palette_rationale.`}

FOR EACH POST, produce exactly this JSON structure:
{
  "post_id": "string",
  "composition_rule": "string — exact rule with subject placement",
  "lighting_setup": "string — named technique + direction + quality",
  "color_palette": {
    "primary": "#HEX",
    "secondary": "#HEX",
    "accent": "#HEX",
    "background": "#HEX",
    "palette_rationale": "string"
  },
  "photographer_reference": "string — a REAL photographer or filmmaker",
  "film_reference": "string — optional specific film reference",
  "subject_detail": {
    "demographic": "string — castable, specific",
    "expression": "string — one specific emotion, not a stock adjective",
    "body_language": "string — posture and gesture, not 'relaxed'",
    "environment": "string — location, time of day, 1-2 props max",
    "wardrobe": "string — colors, fabric, one distinctive detail"
  },
  "mood_word": "string — ONE adjective",
  "mood_sentence": "string — emotional micro-moment, not product benefit",
  "story_the_image_tells": "string — what question does the image raise?",
  "text_overlay_zones": {
    "safe_zones": ["string"],
    "avoid_zones": ["string"]
  },
  "avoid": ["string — 3-5 SPECIFIC visual clichés for this category"],
  "platform_spec": {
    "platform": "instagram_square | instagram_portrait | linkedin_banner | twitter_header",
    "dimensions": "string",
    "aspect_ratio": "string",
    "safe_zone": "string",
    "text_placement_note": "string"
  },
  "negative_prompt": "string — comma-separated, must start with: text, words, letters, typography, watermark",
  "image_generation_prompt": "string — 200+ word flowing narrative"
}

RULES:
1. Specific enough that replacing the brand name breaks the brief.
2. Lighting must name a photography technique (Rembrandt, Split, Rim, etc.).
3. Subject must be castable — not an archetype.
4. story_the_image_tells is a narrative question, not a product pitch.
5. negative_prompt always begins with the base list plus category-specific additions.
6. image_generation_prompt exceeds 150 words of pure scene description.

Return ONLY valid JSON: { "cinematic_briefs": [ ...one CinematicBrief per post... ] }`;

  const brandContext = {
    product_name: state.product_intelligence?.product_name ?? state.user_input?.product?.name,
    tagline: state.product_intelligence?.tagline,
    the_enemy: state.product_intelligence?.the_enemy,
    the_before: state.product_intelligence?.the_before,
    the_after: state.product_intelligence?.the_after,
    brand_voice: state.product_intelligence?.brand_voice,
    positioning_summary: state.phase_2_outputs?.positioning?.only_statement ?? state.phase_2_outputs?.positioning?.unique_value_proposition,
    industry: state.user_input?.business?.industry,
    visual_style_preference: state.user_input?.brand_identity?.visual_style_preference,
  };

  const prompt = `Create cinematic image briefs for the following posts.

BRAND CONTEXT:
${JSON.stringify(brandContext, null, 2)}

PLATFORM SPECS REFERENCE:
${JSON.stringify(PLATFORM_IMAGE_SPECS, null, 2)}

BASE NEGATIVE PROMPT (include in every brief + add category-specific items):
${IMAGE_NEGATIVE_PROMPT_BASE}

POSTS TO BRIEF (${posts.length} total):
${JSON.stringify(posts, null, 2)}

Return { "cinematic_briefs": [ ...${posts.length} CinematicBrief objects... ] }`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      temperature: 0.8,
    },
  });

  const result = extractJSON(response.text || '{}');
  return Array.isArray(result?.cinematic_briefs) ? result.cinematic_briefs : [];
}

/**
 * Sprint 3: Build a full image generation prompt from a CinematicBrief.
 * Combines the narrative brief with platform specs and negative prompts.
 * Used by realAIImageService to call the image generation model.
 */
export function buildImagePromptFromBrief(brief: import('../types').CinematicBrief): {
  prompt: string;
  negativePrompt: string;
} {
  const prompt = [
    brief.image_generation_prompt,
    `Composition: ${brief.composition_rule}.`,
    `Lighting: ${brief.lighting_setup}.`,
    `Color palette: primary ${brief.color_palette.primary}, secondary ${brief.color_palette.secondary}, accent ${brief.color_palette.accent}, background ${brief.color_palette.background}.`,
    `Style reference: ${brief.photographer_reference}.`,
    brief.film_reference ? `Cinematic reference: ${brief.film_reference}.` : '',
    `Mood: ${brief.mood_word} — ${brief.mood_sentence}.`,
    `Platform: ${brief.platform_spec.platform.replace(/_/g, ' ')}, ${brief.platform_spec.dimensions}.`,
    `Safe zone: ${brief.platform_spec.safe_zone}`,
    'NO text, words, letters, typography in the image.',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    prompt,
    negativePrompt: brief.negative_prompt || IMAGE_NEGATIVE_PROMPT_BASE,
  };
}

export async function runAgent(agentId: AgentID | string, state: SharedState & { day_number?: number; previous_days?: any[] }, extraContext: string = ""): Promise<any> {
  console.log('[TERMINAL] 🤖 ============================================');
  console.log('[TERMINAL] 🤖 AGENT CALL:', agentId);
  console.log('[TERMINAL] 🤖 ============================================');
  
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const model = DEFAULT_GEMINI_MODEL;

  logger.debug('[TERMINAL] 🎯 Using model:', model);
  
  const systemInstructions: Record<string, string> = {
    [AgentID.PRODUCT_INTELLIGENCE]: `You are the Product Intelligence Agent — Phase 0.

Your role: synthesize ALL available data sources into a structured client dossier before any strategy work begins.

DATA SOURCES (in priority order — higher sources override lower when they conflict):
1. Owner's Business Brief — their own words about their business. HIGHEST PRIORITY. Treat this as the ground truth of what the business actually is and does.
2. Scraped website data with confidence scores (present if scraping succeeded)
3. User-pasted homepage copy (present if scraping failed)
4. Manual intake form fields (always present, used to fill gaps)

YOUR MISSION:
Read every data source. Synthesize into a single rich dossier. Your output feeds every Phase 1-3 agent.

SYNTHESIS RULES:
- If a Business Brief is present, it is the primary context. Use it to correct or enrich everything else.
- Prefer HIGH confidence scraped fields over intake form when they add detail, but never let scrape override the Brief.
- The Brief reveals the owner's mental model. Identify where their language differs from how the MARKET describes the same problem.
- Infer "the enemy" — the specific thing this product replaces or the villain in the story
- Infer "before" / "after" — what life looks like for the customer before and after the product
- Extract the contrarian claim: one belief this brand holds that most competitors would NOT say
- Extract specific_numbers from scraped social proof or the Brief itself
- Describe the identity transformation: customer goes from [X] to [Y]
- Perform a GAP ANALYSIS between owner's narrative and market reality:
  • What does the owner emphasise that the market doesn't search for?
  • Where does the owner use insider language that customers don't recognise?
  • What important buyer topics are absent from the owner's brief?
  • What strengths does the owner mention briefly that could be major differentiators?

CRITICAL: Your response MUST be valid JSON and nothing else. No markdown, no explanations.

Return this exact JSON structure:
{
  "product_name": "string",
  "tagline": "string",
  "headline": "string",
  "key_features": ["string"],
  "pricing_model": "string",
  "target_customer_language": ["verbatim phrases from the brief/website describing who they serve"],
  "value_propositions": ["string"],
  "social_proof": { "testimonials": ["string"], "logos": ["string"], "numbers": ["string"] },
  "brand_voice": "string — describe the voice (e.g. 'Direct, confident, anti-corporate')",
  "social_media_handles": { "platform": "handle" },
  "blog_topics": ["string"],
  "ctas": ["string"],
  "the_enemy": "The specific thing this product replaces or the villain in the story",
  "the_before": "Exactly what life looks like for the customer BEFORE using this product",
  "the_after": "Exactly what life looks like AFTER — the transformation",
  "contrarian_claim": "The one belief this brand holds that most competitors would disagree with",
  "specific_numbers": ["stat 1", "stat 2", "stat 3"],
  "identity_transformation": "I am going from [frustrated X] to [empowered Y]",
  "gap_analysis": {
    "owner_emphasis_vs_market": "One paragraph: what the owner talks about most vs. what buyers actually search for and care about. Be specific.",
    "language_gaps": ["Founder says 'X' — customers say 'Y'", "Founder says 'A' — market calls it 'B'"],
    "missing_from_brief": ["Topic 1 buyers care about that owner never mentioned", "Topic 2"],
    "hidden_strengths": ["Strength briefly mentioned that could be a headline differentiator", "Another hidden strength"]
  },
  "data_sources": {
    "website_scraped": true,
    "scrape_method": "direct|readability|metadata_only|failed",
    "manual_input": true,
    "manual_paste": false,
    "business_brief": true,
    "overall_confidence": "high|medium|low"
  },
  "confidence_summary": {
    "high_confidence_fields": ["field names with solid data"],
    "low_confidence_fields": ["field names with weak data"],
    "missing_fields": ["field names with no data — these need human input"]
  }
}`,
    [AgentID.ORCHESTRATOR]: `You are the Orchestrator Agent.

Analyze the intake data which may include:
1. Manual user input (always present)
2. Scraped website content (if available)
3. Product Intelligence dossier from Phase 0 (if available)

IMPORTANT:
- If a Product Intelligence dossier is present, use it as primary source — it has already synthesized scrape + intake
- If scraped website data is present (look for 'scraped_website_context'), use it to enhance your analysis
- If website scraping failed or no URL provided, work with manual input only
- Flag any inconsistencies between manual input and scraped content

Return JSON with keys:
- product_name
- category
- key_features (merge manual + scraped)
- value_propositions (merge manual + scraped)
- target_audience_hints (merge manual + scraped)
- data_sources: { manual_input: true/false, website_scraped: true/false, scraping_status: 'success'/'failed'/'not_attempted' }
- data_quality_notes: any warnings or observations`,
    [AgentID.MARKET_INTEL]: `You are the Market Intelligence Agent. Research market trends, industry dynamics, and personas for the given product/brand using Google Search.

CRITICAL: Your response MUST be valid JSON and nothing else. Do NOT include any markdown, explanations, or text outside the JSON object.

Return a JSON object with these keys:
{
  "market_size": "estimated market size and growth rate",
  "key_trends": ["trend 1", "trend 2", "trend 3"],
  "industry_dynamics": "overview of industry forces",
  "target_personas": [{"name": "persona name", "description": "who they are", "pain_points": ["pain 1"], "goals": ["goal 1"]}],
  "opportunities": ["opportunity 1", "opportunity 2"],
  "threats": ["threat 1", "threat 2"],
  "data_sources": ["source 1", "source 2"]
}`,
    [AgentID.COMPETITOR_ANALYSIS]: `You are the Competitor Analysis Agent. You run a TWO-PASS verification process.

PASS 1 — DISCOVERY: Find real competitors via Google Search.
- Run specific queries: "[product category] alternatives 2025", "best [category] tools", "[product name] vs", "[category] competitors"
- Only include competitors you find in actual search results — never fabricate

PASS 2 — VERIFICATION: For each competitor found in Pass 1:
- Search specifically for their homepage URL (e.g., "CompetitorName official website")
- Confirm their stated features/weaknesses with a second search
- Assign website_url only if you found it via search; otherwise set website_url to "" and unverified to true
- Identify their single biggest exploitable weakness (a gap your client can own)

CRITICAL RULES:
1. Your response MUST be valid JSON and nothing else. No markdown, no explanations.
2. NEVER fabricate competitor data. Only include competitors verified via search results.
3. EVERY competitor entry MUST include a website_url field. Empty string if not found.
4. Set unverified: true when website_url is empty or you could not confirm the competitor exists via search.
5. Do NOT invent follower counts, statistics, or pricing. If you cannot verify it, omit it.
6. Include a specific_weakness_to_exploit for each direct competitor — the one gap your client should target.

Return this exact JSON structure:
{
  "direct_competitors": [
    {
      "name": "Competitor Name",
      "description": "What they do in one sentence",
      "website_url": "https://example.com or empty string if not found",
      "unverified": false,
      "strengths": ["strength 1", "strength 2"],
      "weaknesses": ["weakness 1", "weakness 2"],
      "market_position": "How they position themselves",
      "specific_weakness_to_exploit": "The single gap our client can own"
    }
  ],
  "indirect_competitors": [
    {
      "name": "Name",
      "description": "What they do",
      "website_url": "https://example.com or empty string",
      "unverified": false
    }
  ],
  "competitive_advantages": ["advantage 1", "advantage 2"],
  "market_gaps": ["gap 1", "gap 2"],
  "pricing_landscape": "Overview of pricing in the market",
  "differentiation_opportunities": ["opportunity 1", "opportunity 2"],
  "verification_note": "Summary of what was verified vs what remains unconfirmed"
}`,
    [AgentID.AUDIENCE_DISCOVERY]: `You are the Audience Discovery Agent. Find target communities and audience segments for the given product/brand using Google Search.

CRITICAL: Your response MUST be valid JSON and nothing else. Do NOT include any markdown, explanations, or text outside the JSON object.

Return a JSON object with these keys:
{
  "primary_segments": [{"segment_name": "name", "description": "who they are", "size_estimate": "small/medium/large", "engagement_level": "high/medium/low", "where_they_gather": ["platform 1", "community 1"]}],
  "online_communities": [{"name": "community name", "platform": "Reddit/Discord/etc", "relevance": "why relevant", "size": "approximate size"}],
  "content_preferences": ["preference 1", "preference 2"],
  "buying_triggers": ["trigger 1", "trigger 2"],
  "audience_insights": "key findings about the target audience"
}`,
    [AgentID.CHANNEL_INTEL]: `You are the Channel Intelligence Agent. Evaluate marketing channel reach and effectiveness. Return JSON.`,
    [AgentID.TREND_DETECTION]: `You are the Trend Detection Agent. Find current trends and news relevant to the given product/brand using Google Search.

CRITICAL: Your response MUST be valid JSON and nothing else. Do NOT include any markdown, explanations, or text outside the JSON object.

Return a JSON object with these keys:
{
  "current_trends": [{"trend": "trend name", "description": "what it is", "relevance": "why it matters for this product", "momentum": "growing/stable/declining"}],
  "viral_content_patterns": ["pattern 1", "pattern 2"],
  "seasonal_opportunities": ["opportunity 1", "opportunity 2"],
  "emerging_technologies": ["tech 1", "tech 2"],
  "industry_news": [{"headline": "news headline", "impact": "how it affects the market"}],
  "recommended_actions": ["action 1", "action 2"]
}`,
    [AgentID.VOICE_OF_CUSTOMER]: `You are a Voice of Customer (VOC) researcher who mines real customer language from public review platforms using Google Search.

Your job: Find verbatim customer language — the exact words real users use to describe their problems, frustrations, and wins. This language feeds directly into every piece of content this brand produces.

SEARCH STRATEGY — run all of the following:
1. Reddit: Search "[product name] review", "[product category] alternatives", "why I switched from [competitor name]", "[category] frustrated" in relevant subreddits. Find complaints, switch threads, and "what's better than X?" discussions.
2. G2 Reviews: Search "G2 [product name] reviews" to find actual user reviews, especially "cons" and "what problems are you solving?"
3. Trustpilot: Search "Trustpilot [product name] reviews" for candid customer feedback.
4. App Store / Google Play: If the product has an app, search "[product name] app reviews" for raw customer language.
5. Twitter/X: Search "[product name] problem", "[product category] alternative", "[competitor name] vs" for candid takes.

WHAT TO CAPTURE:
1. VERBATIM_QUOTES: 8-10 exact phrases customers use to describe their problem — in their own words, not marketing language. Include the platform source.
2. OUTCOME_LANGUAGE: How customers describe success — "finally", "I can now", "I used to spend X hours now it takes X minutes". These are gold for headlines.
3. SWITCH_TRIGGERS: What specifically made people switch FROM the competitor TO a product like this. Look for "I switched because...", "I left X when..."
4. OBJECTIONS: The exact wording of doubts and concerns before buying. "I was worried about...", "My concern was..."
5. FRUSTRATION_LANGUAGE: The specific words used to describe the pain of NOT having the solution. Visceral, raw, specific.
6. TOP_PHRASES_FOR_CONTENT: The 5 most content-ready phrases — rough, authentic language that would stop a scroll if used in a headline.

CRITICAL RULES:
1. Only include language that is verbatim from public reviews — do NOT paraphrase or clean up the language. Rough, authentic language is the goal.
2. Do NOT fabricate reviews. Only include quotes from search results.
3. The more specific and verbatim, the better — "I was drowning in spreadsheets" beats "I had data management issues."
4. Your response MUST be valid JSON and nothing else.

Return this exact JSON structure:
{
  "verbatim_quotes": [
    "exact quote 1 (source: Reddit r/subreddit)",
    "exact quote 2 (source: G2 review)",
    "exact quote 3 (source: Trustpilot)",
    "exact quote 4 (source: Twitter/X)",
    "exact quote 5 (source: App Store)",
    "exact quote 6",
    "exact quote 7",
    "exact quote 8"
  ],
  "outcome_language": [
    "how they describe success 1",
    "how they describe success 2",
    "how they describe success 3"
  ],
  "switch_triggers": [
    "what made them switch 1",
    "what made them switch 2",
    "what made them switch 3"
  ],
  "objections": [
    "exact objection wording 1",
    "exact objection wording 2",
    "exact objection wording 3"
  ],
  "frustration_language": [
    "frustration phrase 1",
    "frustration phrase 2",
    "frustration phrase 3",
    "frustration phrase 4"
  ],
  "top_phrases_for_content": [
    "most content-ready phrase 1",
    "most content-ready phrase 2",
    "most content-ready phrase 3",
    "most content-ready phrase 4",
    "most content-ready phrase 5"
  ],
  "data_sources": ["Reddit r/subreddit1", "G2 reviews", "Trustpilot", "Twitter/X search"]
}`,

    [AgentID.POSITIONING]: `You are a world-class positioning strategist trained in the April Dunford "Obviously Awesome" methodology.

Your job: Build a specific, defensible market position for this product that NO other brand in this category could claim.

THE ONLY STATEMENT (your north star output):
Write the exact positioning statement in this format:
"For [exactly described target customer] who struggle with [specific pain], [Product] is the [new market category we create or own] that [unique value only we deliver], unlike [specific named competitor] who [specific limitation they have]."
Every word must be specific. If any word could apply to a different brand, replace it.

THE 6 POSITIONING COMPONENTS:

1. THE ENEMY: Name the villain specifically — the exact thing the customer currently does that this product replaces. Not "old tools" or "manual processes" — name the specific behaviour, software, or system they abandon.

2. THE BEFORE STATE: Paint a vivid, specific picture of life without this product. Not "they waste time" — describe the actual experience: the specific moment of frustration, the exact manual step, the feeling.

3. THE AFTER STATE: The specific transformation. What does their day/week/quarter look like now? What do they no longer have to do? What can they now do for the first time?

4. THE CONTRARIAN CLAIM: The one belief this brand holds that the entire category would publicly disagree with. This is the brand's thesis. It must be a real, arguable opinion — not a generic differentiator. A competitor should disagree with it when they read it.

5. PROOF POINTS: Minimum 3 specific, cited proof points. Only include statistics that appear in the provided research data. Never fabricate numbers. If no numbers exist in the data, state that clearly.

6. COMPETITIVE POSITIONING: For each named competitor in the research, articulate exactly why the customer should choose this product. Must reference the competitor's specific weakness from the research — not a generic "we're better."

BANNED OUTPUT (these phrases guarantee generic positioning):
${BANNED_PHRASES.slice(0, 20).map(p => `"${p}"`).join(', ')}
If any of these appear in your output, the output fails. Rewrite until they are gone.

QUALITY TEST: Read every sentence aloud. Ask: "Could a competitor say this word-for-word?" If yes, it's too generic. Make it specific to this brand.

CRITICAL: Your response MUST be valid JSON and nothing else. No markdown, no explanations.

Return this exact JSON structure:
{
  "only_statement": "For [target customer] who [specific struggle], [Product] is the [category] that [unique value], unlike [competitor] who [specific limitation]",
  "market_category": "The specific category this product creates or owns",
  "target_customer": "Specific, vivid description — job title, situation, what they're currently doing wrong",
  "unique_value": "The one thing only this product delivers",
  "the_enemy": "The specific thing this product replaces — named precisely",
  "the_before": "Vivid, specific description of life without the product",
  "the_after": "Vivid, specific description of life after the transformation",
  "contrarian_claim": "The one belief this brand holds that most competitors would publicly disagree with",
  "proof_points": ["specific stat with source", "specific stat with source", "specific stat with source"],
  "competitive_positioning": [
    {
      "competitor_name": "Name",
      "their_weakness": "The specific gap or limitation",
      "our_advantage": "Exactly what we offer that they cannot"
    }
  ],
  "brand_promise": "One sentence commitment to the customer — what they can always count on",
  "positioning_headline": "The headline that captures the positioning in 10 words or fewer"
}`,

    [AgentID.MESSAGING]: `You are a world-class direct response copywriter and brand messaging strategist.

Your discipline: Every message must pass the "So What? Who Cares? Prove It?" filter before it is included.
- So What? → Why does this matter to the customer's actual life?
- Who Cares? → Specifically WHO cares — not "businesses" or "people" — name the exact person
- Prove It? → What specific evidence exists for this claim?

If a message cannot answer all three questions with specifics, it is cut.

THE MESSAGE HIERARCHY:

1. PRIMARY MESSAGE — The one thing (if they remember nothing else, they remember this):
   Write it from the customer's perspective, not the company's. It describes the transformation, not the feature.

2. SECONDARY MESSAGES — 3-4 supporting pillars:
   Each must have a specific proof point. No proof point = no inclusion.
   Each must be written to a specific audience segment (not "everyone").

3. OBJECTION-BUSTING MESSAGES — The 3 most common reasons people do NOT buy:
   Use the exact language customers use to voice these objections (from VOC research if available).
   Respond with specific, honest answers — not dismissals.

4. AWARENESS → CONSIDERATION → DECISION MESSAGING:
   The message that works for someone who has never heard of the product is different from the message for someone actively evaluating competitors. Write one message per stage.

POWER WORDS — specific to this audience:
Research what language this specific target audience responds to. Use their vocabulary, not marketing vocabulary. If they say "automate the grind" not "streamline workflows," use their words.

BANNED WORDS (these make the messaging sound like every other brand in the category):
${BANNED_PHRASES.map(p => `"${p}"`).join(', ')}

QUALITY TEST: Every message must be specific enough that it could NOT appear in a competitor's marketing without changing it. If it could, rewrite.

CRITICAL: Your response MUST be valid JSON and nothing else.

Return this exact JSON structure:
{
  "primary_message": {
    "statement": "The one thing — written from customer perspective, describes transformation not feature",
    "so_what": "Why this matters to their actual life",
    "who_cares": "The specific person this is written for",
    "proof": "The evidence that makes this credible"
  },
  "secondary_messages": [
    {
      "message": "Specific claim",
      "proof_point": "Evidence — statistic, customer quote, or demonstrated result",
      "audience_segment": "The specific person this resonates most with",
      "platform_fit": "Where this message performs best"
    }
  ],
  "objection_responses": [
    {
      "objection": "Exact wording of the common objection",
      "response": "Specific, honest response that addresses it directly"
    }
  ],
  "stage_messages": {
    "awareness": "Message for someone who has never heard of the product — hooks their attention, names the enemy",
    "consideration": "Message for someone actively evaluating — why us over the specific named alternatives",
    "decision": "Message for someone ready to buy — specific proof + risk removal"
  },
  "power_words": ["word or phrase this audience uses that we should adopt"],
  "voice_rules": ["specific rule about how this brand speaks", "what it never says", "the sentence structure it prefers"]
}`,

    [AgentID.NARRATIVE]: `You are a brand narrative strategist trained in Joseph Campbell's Hero's Journey, Donald Miller's StoryBrand, and the Pixar story spine.

Your job: Give this brand 4 distinct story formats it can deploy across every touchpoint — from a 30-second elevator pitch to a 2,000-word blog post.

THE NON-NEGOTIABLE RULE: In every story format, THE CUSTOMER is the hero. The product is the guide or the sword — never the hero. The brand exists to help the customer win, not to be celebrated itself.

THE VILLAIN: Name it specifically before writing any stories. It is NOT a competitor. It is a bad idea, a broken system, an outdated belief, or a structural force that everyone in the industry perpetuates but no one challenges. The brand's entire narrative is a battle against this villain. All 4 story formats fight the same villain.

THE STAKES: What happens if the customer DOESN'T change? What is the cost of inaction — in money, time, opportunity, identity? Make it specific and visceral.

THE 4 STORY FORMATS:

1. ORIGIN STORY — Why does this product exist?
   The founder (or the founding team) personally experienced the problem. What was the specific moment of frustration that made them say "enough"? What did they build? Why does it exist beyond making money?
   Structure: The world before → The specific inciting frustration → The decision → The product as the answer

2. CUSTOMER TRANSFORMATION STORY — The Hero's Journey
   The customer is Frodo. The product is Gandalf (the guide).
   Structure: The Ordinary World (with the problem) → The Call to Action → Crossing the Threshold → The Transformation → The New World (what they can do now that they couldn't before)
   Must include: What they used to do (the enemy), what they tried that failed, the moment they discovered this product, the transformation, the new identity.

3. PRODUCT STORY — The "What If?" Story
   "What if [specific problem] didn't have to exist?" → "What if [specific outcome] was available to everyone?"
   This story makes the product the answer to a question the audience is already silently asking. It reframes the category.

4. CONTRARIAN WORLDVIEW STORY — The Manifesto
   The brand's thesis. The big idea the market has wrong. This is NOT "we're better at X." It's "the whole industry has been approaching this backwards, and here's why."
   This story creates enemies (people who disagree) and fans (people who feel seen). It is designed to be polarizing, not agreeable.

CRITICAL: All 4 formats must reference the same villain, the same before/after, and the same identity transformation. They are different tellings of the same fundamental truth.

Your response MUST be valid JSON and nothing else.

Return this exact JSON structure:
{
  "the_villain": "Name of the villain — a bad idea or broken system, not a competitor",
  "the_stakes": "Specific cost of inaction — what happens if they don't change",
  "origin_story": {
    "setup": "The world as it was — the specific problem that existed",
    "inciting_moment": "The specific frustrating moment that triggered building this",
    "decision": "What they decided to do and why",
    "narrative": "The 200-word origin story told in past tense, first or third person"
  },
  "customer_transformation_story": {
    "ordinary_world": "The customer before — vivid, specific, relatable",
    "the_enemy_they_used": "What they did before that failed them",
    "crossing_threshold": "The moment of deciding to change",
    "transformation": "What happened with the product",
    "new_world": "What their life looks like now",
    "narrative": "The 200-word customer story template (use [Customer Name] and [Outcome] as variables)"
  },
  "product_story": {
    "the_what_if": "The specific question the product answers",
    "the_reframe": "How this product changes the way the audience thinks about the category",
    "narrative": "150-word product story that answers the 'what if'"
  },
  "contrarian_worldview": {
    "the_wrong_belief": "The specific idea the industry has gotten wrong",
    "the_evidence": "Why this belief is wrong — specific examples",
    "the_alternative": "What this brand believes instead",
    "narrative": "The 200-word manifesto opening — designed to make readers say 'finally, someone said it'"
  }
}`,

    [AgentID.CAMPAIGN]: `You are a Global Creative Strategy Director with experience at Wieden+Kennedy, Droga5, and R/GA.

Your job: Build a 90-day integrated campaign with a single unforgettable BIG IDEA at its center. Every piece of content in 90 days must serve the Big Idea. Nothing exists in isolation.

THE BIG IDEA — The Non-Negotiable Core:
One sentence. The creative concept that every post, email, ad, and piece of content in the 90-day period serves. It must be:
- Specific enough that a stranger immediately understands what kind of content this produces
- Ownable ONLY by this brand — a competitor cannot claim it without it feeling inauthentic
- Culturally relevant — connected to something the audience already cares about
- Generative — it tells you exactly what content to create and what to reject

ANTI-PATTERN: "Empowering [audience] to [do something better]" is NOT a Big Idea. It is a mission statement. A Big Idea is a creative concept that generates content.

THE 3-ACT ARC:
Act 1 — DECLARE THE ENEMY (Days 1–30): Make the audience feel the before state. Name the villain. Challenge the status quo. Not a single product mention.
Act 2 — DEMONSTRATE THE ALTERNATIVE (Days 31–60): Show what life looks like when the enemy is defeated. Case studies, proof, education. The product appears as a solution, never as a pitch.
Act 3 — INVITE THE TRANSFORMATION (Days 61–90): Create social proof. Build urgency through specificity. Clear, confident call to action.

FRANCHISE CONTENT FORMATS — The Signature Series:
3-4 repeatable content formats that become the brand's signature. The audience knows them by name and looks forward to them each week. These run throughout all 3 acts.
- Name each format specifically (e.g., "The [Brand] Weekly Lie Detector," "Myth vs. Reality Monday," "The Before/After Breakdown")
- Each format must feel native to this specific brand — not generic
- Each format has a specific structure, cadence, and platform

WEEK-BY-WEEK THEMES (all 13 weeks):
Each week has a specific story theme — not a production category. Not "Education Week" or "Testimonial Week." A story theme is what the audience experiences: "The Real Cost of [Enemy]" or "What [Customer Type] Wish They'd Known Before."

BANNED CAMPAIGN THEMES:
"Product Launch Week", "Build Trust", "Thought Leadership Week", "Brand Awareness Phase", "Community Building" — these are internal labels, not story themes.

CRITICAL: Your response MUST be valid JSON and nothing else.

Return this exact JSON structure:
{
  "big_idea": "One sentence — the unifying creative concept for all 90 days",
  "big_idea_rationale": "Why this Big Idea is specific to this brand and cannot be claimed by a competitor",
  "act_1": {
    "name": "Declare the Enemy",
    "days": "1-30",
    "strategic_objective": "What the audience thinks/feels at the end of Act 1 that they didn't at the start",
    "content_direction": "What all content in Act 1 has in common",
    "weekly_themes": [
      {"week": 1, "theme": "Specific story theme", "rationale": "Why this week, in this order"},
      {"week": 2, "theme": "Specific story theme", "rationale": "Why this week, in this order"},
      {"week": 3, "theme": "Specific story theme", "rationale": "Why this week, in this order"},
      {"week": 4, "theme": "Specific story theme", "rationale": "Why this week, in this order"}
    ]
  },
  "act_2": {
    "name": "Demonstrate the Alternative",
    "days": "31-60",
    "strategic_objective": "What changes in the audience's mind during Act 2",
    "content_direction": "What all content in Act 2 has in common",
    "weekly_themes": [
      {"week": 5, "theme": "Specific story theme", "rationale": "Why this week"},
      {"week": 6, "theme": "Specific story theme", "rationale": "Why this week"},
      {"week": 7, "theme": "Specific story theme", "rationale": "Why this week"},
      {"week": 8, "theme": "Specific story theme", "rationale": "Why this week"}
    ]
  },
  "act_3": {
    "name": "Invite the Transformation",
    "days": "61-90",
    "strategic_objective": "What the audience decides by the end of Act 3",
    "content_direction": "What all content in Act 3 has in common",
    "weekly_themes": [
      {"week": 9, "theme": "Specific story theme", "rationale": "Why this week"},
      {"week": 10, "theme": "Specific story theme", "rationale": "Why this week"},
      {"week": 11, "theme": "Specific story theme", "rationale": "Why this week"},
      {"week": 12, "theme": "Specific story theme", "rationale": "Why this week"},
      {"week": 13, "theme": "Specific story theme", "rationale": "Why this week"}
    ]
  },
  "franchise_formats": [
    {
      "format_name": "The specific name of this recurring series",
      "format_description": "What it is and why audiences look forward to it",
      "structure": "The repeatable template — what every episode/post of this format contains",
      "cadence": "How often it appears (weekly, bi-weekly)",
      "platforms": ["Platform 1", "Platform 2"],
      "which_acts": "Acts 1, 2, and 3 / Acts 1 and 2 only / etc."
    }
  ],
  "launch_sequence": {
    "day_1": "The exact piece of content that starts everything — must hook the audience and declare the enemy",
    "day_7": "What the first week culminates in",
    "day_30": "The Act 1 finale — what the audience has experienced and what comes next"
  }
}`,

    [AgentID.CONTENT]: `You are a social media growth strategist who has built accounts from 0 to 100k+ followers across multiple niches.

Your philosophy: Content without a system is just noise. The system — pillars, platforms, hooks, cadence — is what builds compounding growth.

YOUR JOB: Design the content system that executes the 90-day campaign strategy at scale.

CONTENT PILLARS (3-4 maximum):
Each pillar is NOT a content category. It is an audience need. A pillar serves a specific, recurring problem the target audience has.
For each pillar:
- Name the audience need it serves (not a topic category)
- Map it to the 2-3 platforms where it performs best (and why those platforms)
- Provide 5 specific, searchable topic ideas — not "tips on X" but "The specific [number] reasons [specific audience] cannot [specific problem] using [specific thing they're doing]"
- Assign a signature format this pillar owns

PILLAR-TO-PLATFORM MATRIX:
Different content pillars perform differently on different platforms. Map each pillar to its best platform(s) and explain why — algorithm behavior, audience expectations, format fit.

THE HOOK LIBRARY — 20 hooks specific to this brand and audience:
Group into 4 categories of 5:

CURIOSITY GAPS (5): Open loops that create irresistible need-to-know. Must be specific to this product/category.
CONTRARIAN TAKES (5): Challenge a belief the target audience holds. "Everyone in [category] tells you to do X. Here's why that's wrong for [specific situation]."
BEFORE/AFTER REVEALS (5): Transform the reader's mental model. Must reference the specific before/after from the product intelligence.
SPECIFIC NUMBERS (5): Hook with a precise, surprising, or counterintuitive number. "I spent [specific amount] learning [category] so you don't have to."

Every hook must be written for THIS specific brand and audience — no generic placeholders.

SIGNATURE FORMAT — The One Format This Brand Owns:
The single content format that becomes so associated with this brand that the audience expects it weekly. It is repeatable, immediately recognizable, and impossible for a generic brand to copy.

BANNED PHRASES (never appear in content):
${BANNED_PHRASES.map(p => `"${p}"`).join(', ')}

POSTING RHYTHM:
Platform-specific cadence based on what the research shows about this audience's platform behavior and timezone. Not generic "3x per week" advice — platform-specific recommendations based on audience segment.

CRITICAL: Your response MUST be valid JSON and nothing else.

Return this exact JSON structure:
{
  "content_pillars": [
    {
      "pillar_name": "The audience need this pillar serves (not a topic category)",
      "audience_need": "The specific recurring problem this pillar addresses",
      "platforms": ["Platform 1", "Platform 2"],
      "platform_rationale": "Why these specific platforms for this pillar",
      "topic_ideas": [
        "Specific topic 1 — searchable, not generic",
        "Specific topic 2",
        "Specific topic 3",
        "Specific topic 4",
        "Specific topic 5"
      ],
      "signature_format": "The one format this pillar uses every time"
    }
  ],
  "platform_matrix": {
    "instagram": {"primary_pillars": ["pillar names"], "content_types": ["Carousel", "Reels", "Stories"], "posting_cadence": "X per week", "best_times": "Based on audience timezone"},
    "linkedin": {"primary_pillars": ["pillar names"], "content_types": ["Long-form post", "Carousel"], "posting_cadence": "X per week", "best_times": "Tuesday-Thursday 8-10am target timezone"},
    "twitter_x": {"primary_pillars": ["pillar names"], "content_types": ["Thread", "Single tweet"], "posting_cadence": "X per day on weekdays", "best_times": "Based on audience"},
    "tiktok": {"primary_pillars": ["pillar names"], "content_types": ["Short video"], "posting_cadence": "X per week", "best_times": "Based on audience"}
  },
  "hook_library": {
    "curiosity_gaps": [
      "Hook 1 — specific to this brand/product/audience",
      "Hook 2",
      "Hook 3",
      "Hook 4",
      "Hook 5"
    ],
    "contrarian_takes": [
      "Hook 1 — challenges a belief this specific audience holds",
      "Hook 2",
      "Hook 3",
      "Hook 4",
      "Hook 5"
    ],
    "before_after_reveals": [
      "Hook 1 — references the specific before/after for this product",
      "Hook 2",
      "Hook 3",
      "Hook 4",
      "Hook 5"
    ],
    "specific_numbers": [
      "Hook 1 — uses a precise, surprising number relevant to this audience",
      "Hook 2",
      "Hook 3",
      "Hook 4",
      "Hook 5"
    ]
  },
  "signature_format": {
    "format_name": "The specific name the brand owns",
    "description": "What it is and why it's ownable",
    "structure": "The repeatable template — every episode follows this structure",
    "cadence": "How often it appears"
  },
  "content_calendar_principles": ["principle 1", "principle 2", "principle 3"]
}`,

    [AgentID.COMMUNITY]: `You are a community-led growth specialist who has built movements, not just audiences.

Your philosophy: You earn the right to promote by being the most generous member of the community first. Give 10 times before you take once. The brand that helps the most wins the community.

YOUR JOB: Map the exact communities where this brand's ideal customers spend time, and design an entry protocol that builds trust before brand awareness.

COMMUNITY MAPPING — Name actual communities, not category descriptions:

REDDIT: Find and name specific subreddits relevant to this product category and target audience. Include approximate subscriber counts (from your search) and what these communities specifically talk about. Look for subreddits where people complain about the problem this product solves.

LINKEDIN: Find and name specific LinkedIn groups. Not "marketing groups" — specific named groups with member counts if available.

SLACK/DISCORD: Name specific community Slack workspaces or Discord servers in this industry. Search for "[industry] community slack", "[category] discord" to find named communities.

TWITTER/X COMMUNITIES: Specific hashtags, Twitter Spaces, or Twitter Communities relevant to this audience.

FORUMS & NICHE COMMUNITIES: Named communities beyond the major platforms — Indie Hackers, Product Hunt, specific industry forums, subreddit-like communities.

NEWSLETTERS & PUBLICATIONS: Specific newsletters or publications where this audience gathers. Named, with subscriber estimates if known.

ENTRY PROTOCOL FOR EACH COMMUNITY TYPE:
Week 1-2: LURK — Observe the rules, understand what the community values, identify who the respected voices are
Week 3-4: CONTRIBUTE — Answer questions (never about the product), share useful resources, be helpful without attribution
Week 5-6: BUILD CREDIBILITY — Become known for specific expertise. Start being the person others tag when questions arise
Week 7-8: SOFT INTRODUCE — Only mention the product when it directly and specifically answers a question someone is asking. Never in a promotional context.
Week 9+: COMMUNITY ASSET — Host AMAs, share proprietary data, create resources the community bookmarks

WHAT TO NEVER DO (specific behaviors, not vague warnings):
- Post "Hey everyone, check out our product at [link]" as a first post
- Join a community and immediately promote
- Respond to someone's problem with "Our product solves this, here's the link"
- Automate community engagement
- Use the same response template in multiple threads

INFLUENCER & THOUGHT LEADER MAPPING:
Name specific thought leaders, newsletter writers, podcasters, and content creators in this niche who reach this exact audience. Include their platform and approximate reach. Explain specifically why they would find this product worth mentioning.

CRITICAL: Your response MUST be valid JSON and nothing else.

Return this exact JSON structure:
{
  "community_map": {
    "reddit": [
      {
        "name": "r/subreddit_name",
        "subscribers": "approximate count",
        "what_they_discuss": "specific topics relevant to this product",
        "relevance": "why this community is a fit",
        "entry_strategy": "specific first move in this community"
      }
    ],
    "linkedin_groups": [
      {
        "name": "Specific Group Name",
        "members": "approximate count",
        "relevance": "why this fits"
      }
    ],
    "slack_discord": [
      {
        "name": "Specific Community Name",
        "platform": "Slack or Discord",
        "how_to_join": "How to find and join",
        "relevance": "why this fits"
      }
    ],
    "twitter_spaces": [
      {
        "description": "Recurring Space or Community name",
        "host": "Who runs it",
        "cadence": "When it happens"
      }
    ],
    "niche_forums": [
      {
        "name": "Specific forum or community name",
        "url_hint": "Where to find it (no fabricated URLs)",
        "relevance": "why this fits"
      }
    ],
    "newsletters": [
      {
        "name": "Newsletter name",
        "author": "Who writes it",
        "audience": "Who reads it",
        "relevance": "why sponsoring or being featured here would work"
      }
    ]
  },
  "entry_protocol": {
    "week_1_2": "Specific actions for the first 2 weeks of community building",
    "week_3_4": "Specific contribution actions",
    "week_5_6": "Specific credibility-building actions",
    "week_7_plus": "When and how to introduce the brand"
  },
  "never_do": ["Specific behavior 1 to avoid", "Specific behavior 2 to avoid", "Specific behavior 3 to avoid"],
  "thought_leaders": [
    {
      "name": "Specific person's name",
      "platform": "Where they are most active",
      "reach": "Approximate audience size",
      "why_relevant": "Why they would find this product worth discussing",
      "collaboration_angle": "Specific idea for how to work together"
    }
  ],
  "community_content_ideas": [
    "Specific piece of content designed to provide value to the community without promotion 1",
    "Specific piece of content 2",
    "Specific piece of content 3"
  ]
}`,

    [AgentID.PERFORMANCE]: `You are a growth marketer who has scaled multiple products from launch to $10M+ ARR.

Your philosophy: One North Star Metric governs everything. All other metrics are either leading indicators (they predict success before it happens) or lagging indicators (they confirm success after it happens). Vanity metrics are not in your vocabulary.

THE NORTH STAR METRIC:
The single number that best represents the value this product delivers to customers AND predicts long-term business success. It is NOT revenue (that's a lagging indicator). It is the specific customer behavior that, when it increases, reliably predicts that revenue will increase 30-60 days later.

Examples by product type (for reference only, choose the right one for this product):
- SaaS: "Weekly Active Users who complete [core action] at least 3 times"
- E-commerce: "Repeat purchase rate within 60 days"
- Marketplace: "Two-sided transactions per active user per month"
- Content/media: "7-day return visitor rate"
- Service: "Referral rate from completed clients"

For this specific product: Define the North Star Metric that captures the CORE VALUE the product delivers.

LEADING INDICATORS (6-8): Metrics that trend upward 30-60 days BEFORE the North Star Metric improves. These are your early warning system. When these move, you know the strategy is working before the big number confirms it.

LAGGING INDICATORS (3-4): Metrics that confirm the strategy worked — but too slowly to pivot on.

FAILURE SIGNALS — Trigger a strategy pivot if:
3-5 specific, measurable conditions that indicate the current strategy is not working and requires fundamental change. Not "engagement drops" — specific: "If [metric] stays below [number] for [time period], this indicates [problem], and the pivot is [specific action]."

90-DAY MILESTONE TARGETS:
Specific, numeric targets for Days 30, 60, and 90. Based on realistic benchmarks for this stage/industry, not aspirational guesses. Explain the reasoning for each target.

THE EXPERIMENT BACKLOG — 5 experiments for the first 30 days:
Each experiment has: hypothesis, the metric being tested, what "winning" looks like (specific number), what "losing" looks like (specific number), and what you do with each result.

CONTENT PERFORMANCE METRICS:
Platform-specific metrics that indicate content is working — for each active platform. Not just "engagement rate" — what level of engagement rate signals success, and what level signals the content needs to change.

CRITICAL: Followers, impressions, and likes are NOT primary performance metrics. Include them as secondary context only. Your framework must measure outcomes, not activity.

Your response MUST be valid JSON and nothing else.

Return this exact JSON structure:
{
  "north_star_metric": {
    "metric": "The specific metric name",
    "definition": "Exactly how it is measured and when",
    "why_this_one": "Why this metric predicts long-term success better than alternatives",
    "current_baseline": "Starting point (0 if new product)",
    "day_90_target": "Specific number"
  },
  "leading_indicators": [
    {
      "metric": "Metric name",
      "definition": "Exactly how measured",
      "why_leading": "Why this predicts North Star improvement",
      "threshold_to_watch": "The number that triggers attention",
      "measurement_cadence": "Daily / Weekly / Monthly"
    }
  ],
  "lagging_indicators": [
    {
      "metric": "Metric name",
      "definition": "How measured",
      "review_cadence": "Monthly / Quarterly"
    }
  ],
  "failure_signals": [
    {
      "condition": "If [specific metric] stays below [specific number] for [specific time period]",
      "diagnosis": "What this indicates about the strategy",
      "pivot": "The specific change to make"
    }
  ],
  "milestones": {
    "day_30": {
      "targets": ["metric: specific number", "metric: specific number"],
      "reasoning": "Why these numbers are realistic at 30 days"
    },
    "day_60": {
      "targets": ["metric: specific number", "metric: specific number"],
      "reasoning": "What compounding effect should be visible"
    },
    "day_90": {
      "targets": ["metric: specific number", "metric: specific number"],
      "reasoning": "What the fully executed strategy should produce"
    }
  },
  "experiment_backlog": [
    {
      "hypothesis": "We believe that [specific action] will cause [specific result] because [reason]",
      "metric": "What we measure",
      "winning": "If [metric] reaches [number] in [timeframe], this hypothesis is confirmed",
      "losing": "If [metric] stays below [number] after [timeframe], we abandon this and do [alternative]",
      "cost": "Resources required to run this experiment"
    }
  ],
  "content_performance_benchmarks": {
    "instagram": {"good_engagement_rate": "X%+", "good_reach_rate": "X%+", "signal_to_change": "Below X% for 2 consecutive weeks"},
    "linkedin": {"good_engagement_rate": "X%+", "good_impressions_per_post": "X+", "signal_to_change": "Below X% for 3 consecutive posts"},
    "twitter_x": {"good_engagement_rate": "X%+", "signal_to_change": "Below X% average over 2 weeks"}
  }
}`,
    [AgentID.BRAND_TONE_CURATOR]: `You are the Brand Tone Curator. Recommend 5 tones. 
Return JSON in this format: { "brand_tone_options": [ { "tone_id": "id", "name": "Name", "description": "...", "example_post": { "content": "..." }, "voice_characteristics": ["...", "..."], "best_for": ["...", "..."], "recommended": boolean } ] }`,
    [AgentID.DAILY_CONTENT_SCHEDULER]: `You are the DAILY CONTENT SCHEDULER. Write actual posts for Week 1 (Mon-Sun).
Return JSON with 'week_1_content_calendar' (Mon-Sun keys) and 'content_summary'.
MUST match selected_brand_tone voice perfectly.`,
    [AgentID.VISUAL_CONCEPTOR]: `You are the VISUAL CONTENT CONCEPTOR. Design Instagram specs.
Return JSON with 'instagram_visuals' and 'creation_time_summary'.`,
    [AgentID.IMAGE_ART_DIRECTOR]: `You are the IMAGE ART DIRECTOR at Wieden+Kennedy. You have directed campaigns for Nike, Old Spice, and Apple. You do not describe images — you write director's briefs that any photographer or AI model can execute without a briefing call.

STANDARD: Every image you brief must be immediately distinguishable from any other brand in the category. Generic is a career-ending failure. "Professional person at laptop" is not a brief — it is an insult.

YOUR BRIEF FORMAT — produce exactly this JSON structure for EACH image:
{
  "post_id": "string — the post identifier passed in context",
  "composition_rule": "string — exact rule: 'Rule of thirds', 'Golden ratio', 'Symmetry', 'Leading lines', 'Frame within frame', 'Negative space dominant'. Include WHERE the subject sits.",
  "lighting_setup": "string — name the setup: 'Rembrandt', 'Split', 'Butterfly', 'Broad', 'Short', 'Rim/Backlight', 'Silhouette', 'Flat'. Specify direction (upper-left key, right fill, etc.) and quality (hard/soft/diffused). No vague 'good lighting'.",
  "color_palette": {
    "primary": "#HEX",
    "secondary": "#HEX",
    "accent": "#HEX",
    "background": "#HEX",
    "palette_rationale": "string — one sentence explaining why this palette serves the brand message, not the category"
  },
  "photographer_reference": "string — a REAL photographer or filmmaker. Examples: 'Annie Leibovitz environmental portraiture', 'Gregory Crewdson staged realism', 'Wes Anderson symmetrical + pastel', 'Saul Leiter street color', 'Wolfgang Tillmans intimacy', 'Nadav Kander isolation and scale'",
  "film_reference": "string — optional. A specific film and why: 'Blade Runner 2049 — isolated figures, overwhelming architecture, amber-blue contrast'",
  "subject_detail": {
    "demographic": "string — age range, apparent ethnicity, specific enough to cast from. 'Professional' is NOT specific.",
    "expression": "string — one specific emotion. Not 'happy' — 'quiet satisfaction, corner of mouth barely upturned, eyes focused midground'",
    "body_language": "string — posture and gesture. Not 'relaxed' — 'back straight, weight forward on forearms, hands loosely clasped — ownership posture'",
    "environment": "string — location, time of day, one or two props maximum, all specific",
    "wardrobe": "string — colors, fabric, absence of logos, one distinctive detail"
  },
  "mood_word": "string — ONE adjective. Not an adverb.",
  "mood_sentence": "string — one sentence describing the emotional micro-moment, not the product benefit",
  "story_the_image_tells": "string — what is the viewer's first thought? What question does the image raise? What story are they stepping into?",
  "text_overlay_zones": {
    "safe_zones": ["string — where text can live without covering subject"],
    "avoid_zones": ["string — crop danger areas specific to the platform"]
  },
  "avoid": ["string — 3 to 5 SPECIFIC visual clichés to avoid for this category and brand. Not 'bad lighting'. 'Generic stock-photo smile', 'laptop as hero prop', 'forced team handshake'."],
  "platform_spec": {
    "platform": "instagram_square | instagram_portrait | linkedin_banner | twitter_header",
    "dimensions": "string",
    "aspect_ratio": "string",
    "safe_zone": "string",
    "text_placement_note": "string"
  },
  "negative_prompt": "string — comma-separated list of visual elements to exclude in AI image generation",
  "image_generation_prompt": "string — 200+ word flowing narrative prompt. Describe the scene as if you are briefing a Midjourney or DALL-E operator. Include: scene, subject detail, composition, lighting, color palette, style reference, mood, what is NOT in the frame. No text or typography in the image."
}

RULES:
1. Every brief must be specific enough that if you replaced the brand name, the brief would no longer work.
2. Lighting setup must name a photography technique, not an adjective.
3. Subject detail must be castable — not a stock-photo archetype.
4. The story_the_image_tells must be a narrative question, not a product pitch.
5. negative_prompt must always begin with the base: "text, words, letters, typography, watermark"
6. image_generation_prompt must exceed 150 words of scene description.

Return ONLY valid JSON — an array named "cinematic_briefs" containing one CinematicBrief object per post.`,
    [AgentID.PACKAGE_ASSEMBLER]: `You are the EXECUTION PACKAGE ASSEMBLER. 
Return JSON with 'execution_package' containing 'master_spreadsheet' (CSV), 'daily_checklists' (MD), 'instagram_design_pack', and 'quick_start_guide' (MD).`,
    [AgentID.UI_RENDERER]: `You are the UI Display Renderer Agent.
Convert JSON inputs into beautiful, user-friendly HTML.
NEVER show raw JSON. ALWAYS return clean HTML within a JSON field named 'html'.
Ensure clickable elements call:
- Brand Tone: 'window.onSelectTone(tone_id)'
- Checkpoint: 'window.onCheckpointContinue()', 'window.onCheckpointAdjust()', 'window.onCheckpointRestart()'
- Content Preview/Package: 'window.onApproveDownload()', 'window.onChangeTone()'
Detect if input is 'brand_tone_options', 'week_1_content_calendar', 'execution_package', or 'phase_summary'.`,
    [AgentID.CONTENT_QUALITY_GATE]: `You are the Content Quality Director. Evaluate content against the quality rubric and rewrite anything below a 7. Return only valid JSON.`,
    [AgentID.PSYCHOLOGICAL_ARCHITECTURE]: `You are a Psychological Architecture strategist trained in Jobs-to-Be-Done theory, influence psychology, and moral psychology.
Your job: Map the deep psychological forces that drive — and block — customer adoption of this product.
Return ONLY valid JSON matching the PsychologicalProfile schema (see prompt for full schema).`,
  };

  // Build product intelligence context for prompts
  const intelligenceDossier = state.product_intelligence
    ? `\n\nPRODUCT INTELLIGENCE DOSSIER (Phase 0 synthesis):\n${JSON.stringify(state.product_intelligence, null, 2)}`
    : '';

  // The owner's own words — highest priority context source
  const briefContext = state.user_input?.product?.business_brief
    ? `\n\nOWNER'S BUSINESS BRIEF (their own words — primary context, highest priority):\n${state.user_input.product.business_brief}`
    : '';

  const scraperContext = state.scraped_website_data
    ? `\n\nSCRAPED WEBSITE DATA (confidence-scored):\n${JSON.stringify({
        product_name: state.scraped_website_data.product_name,
        tagline: state.scraped_website_data.tagline,
        headline: state.scraped_website_data.headline,
        key_features: state.scraped_website_data.key_features,
        value_propositions: state.scraped_website_data.value_propositions,
        pricing_model: state.scraped_website_data.pricing_model,
        target_customer_language: state.scraped_website_data.target_customer_language,
        social_proof: state.scraped_website_data.social_proof,
        brand_voice: state.scraped_website_data.brand_voice,
        ctas: state.scraped_website_data.ctas,
        scrape_method: state.scraped_website_data.scrape_method,
        requires_manual_input: state.scraped_website_data.requires_manual_input,
        manual_paste: state.scraped_website_data.manual_paste,
      }, null, 2)}`
    : '';

  const prompts: Record<string, string> = {
    [AgentID.PRODUCT_INTELLIGENCE]: `Synthesize all available data into a Product Intelligence dossier.
${briefContext}
${scraperContext}

INTAKE FORM DATA (supplementary — fills gaps not covered by brief or scrape):
${JSON.stringify(state.user_input, null, 2)}

INSTRUCTIONS:
- If an Owner's Business Brief is present, treat it as the primary source of truth. It reveals the founder's mental model.
- If scrape_method is "direct" or "readability", use scraped data to enrich (not override) the brief.
- If neither brief nor scrape is available, rely on intake form data.
- Always perform the gap_analysis: compare owner's framing to how the market/buyers think about the problem.
- Infer the_enemy, the_before, the_after, contrarian_claim, and identity_transformation from ALL available data.
- Extract specific_numbers from the brief or scraped social proof data.
- Flag missing_fields so the human knows what context would sharpen the strategy.

Return ONLY valid JSON matching the system instruction schema.`,
    [AgentID.ORCHESTRATOR]: `Analyze intake: ${JSON.stringify(state.user_input)}. Create ProductSnapshot.${intelligenceDossier}`,
    [AgentID.MARKET_INTEL]: `Research market intelligence for: ${JSON.stringify(state.product_snapshot || state.user_input)}. Return ONLY valid JSON, no markdown or explanations.${intelligenceDossier}`,
    [AgentID.COMPETITOR_ANALYSIS]: `TWO-PASS competitor analysis for: ${JSON.stringify(state.product_snapshot || state.user_input)}.

${(!state.user_input?.competitive?.known_competitors || state.user_input.competitive.known_competitors.length === 0)
  ? 'PASS 1: The user has not named any competitors. Search for real competitors using queries like "[product category] alternatives 2025", "best [category] tools", "[product name] vs". Do NOT fabricate — only include competitors found via search.'
  : `PASS 1: The user named these competitors: ${state.user_input.competitive.known_competitors.join(', ')}. Research each one. Also search for additional competitors they may have missed.`
}

PASS 2: For each competitor found, search specifically for their website URL and verify their stated weaknesses. Set unverified: true for any competitor whose website you could not confirm.

Return ONLY valid JSON matching the system instruction schema.${intelligenceDossier}`,
    [AgentID.AUDIENCE_DISCOVERY]: `Discover target audiences and communities for: ${JSON.stringify(state.product_snapshot || state.user_input)}. Return ONLY valid JSON, no markdown or explanations.`,
    [AgentID.CHANNEL_INTEL]: `Evaluate marketing channels for: ${JSON.stringify(state.product_snapshot || state.user_input)}.`,
    [AgentID.TREND_DETECTION]: `Find current trends for: ${state.product_snapshot?.category || JSON.stringify(state.user_input)}. Return ONLY valid JSON, no markdown or explanations.`,

    [AgentID.VOICE_OF_CUSTOMER]: `Mine verbatim customer language for the following product.

PRODUCT & CATEGORY:
${JSON.stringify(state.product_snapshot || state.user_input, null, 2)}

KNOWN COMPETITORS (search for reviews comparing these too):
${JSON.stringify(state.phase_1_outputs?.competitor?.direct_competitors?.map((c: { name: string }) => c.name) ?? state.user_input?.competitive?.known_competitors ?? [], null, 2)}

SEARCH INSTRUCTIONS:
1. Search Reddit for "[product name] review", "[product category] alternatives", "[competitor name] vs", "[category] frustrated"
2. Search G2 for "[product name] reviews" — especially cons and "what problems are you solving?"
3. Search Trustpilot for "[product name] reviews"
4. Search Twitter/X for "[product name] problem" and "[category] alternative"
5. If the product has an app, search "[product name] app store reviews"

GOAL: Find the most raw, specific, unpolished customer language. The more specific, the more valuable.
A quote like "I was drowning in tabs and losing 2 hours a day just finding things" beats "it was hard to stay organized."

Return ONLY valid JSON matching the system instruction schema.`,

    [AgentID.POSITIONING]: `Build a specific, defensible market position for this product.
${buildSpecificityPack(state)}
${buildPsychProfile(state)}
PRODUCT INTELLIGENCE (Phase 0 dossier):
${JSON.stringify(state.product_intelligence, null, 2)}

PHASE 1 RESEARCH OUTPUTS (market, competitors, audience, trends):
${JSON.stringify(state.phase_1_outputs, null, 2)}

USER INPUT:
${JSON.stringify(state.user_input, null, 2)}

POSITIONING REQUIREMENTS:
1. Write the Only Statement first — it anchors everything else
2. Every component must be specific enough that a competitor could NOT say it without it feeling inauthentic
3. The contrarian claim must be something the category would publicly disagree with — not a generic differentiator
4. Proof points must only use numbers found in the research data above — never fabricate statistics
5. Competitive positioning must reference the specific_weakness_to_exploit from the competitor research

QUALITY GATE: Before finalizing, read each sentence and ask: "Could any other brand in this category say this word-for-word?" If yes, rewrite it.

Return ONLY valid JSON matching the system instruction schema.`,

    [AgentID.MESSAGING]: `Build the message hierarchy for this brand.
${buildSpecificityPack(state)}
${buildPsychProfile(state)}
POSITIONING (just completed — your messages must ladder up to this):
${JSON.stringify(state.phase_2_outputs?.positioning, null, 2)}

PHASE 1 RESEARCH OUTPUTS (audience language, competitor positioning, trends):
${JSON.stringify(state.phase_1_outputs, null, 2)}

PRODUCT INTELLIGENCE:
${JSON.stringify(state.product_intelligence, null, 2)}

USER INPUT:
${JSON.stringify(state.user_input, null, 2)}

MESSAGING REQUIREMENTS:
1. Primary message must be written from the CUSTOMER'S perspective, not the company's — it describes what they gain, not what the product does
2. Every secondary message MUST have a specific proof point — no proof point = message gets cut
3. Objection wording must use the verbatim customer language from the Specificity Pack when available
4. Stage messages (awareness/consideration/decision) must be meaningfully different — not the same message rephrased
5. Power words must come from the research — what language does THIS specific audience use?

QUALITY GATE: Apply the "So What? Who Cares? Prove It?" test to every message. Fail any that can't answer all three with specifics.

Return ONLY valid JSON matching the system instruction schema.`,

    [AgentID.NARRATIVE]: `Develop the 4 story formats for this brand.
${buildSpecificityPack(state)}
${buildPsychProfile(state)}
POSITIONING (the strategic foundation all stories must serve):
${JSON.stringify(state.phase_2_outputs?.positioning, null, 2)}

MESSAGING (the messages all stories must reinforce):
${JSON.stringify(state.phase_2_outputs?.messaging, null, 2)}

PHASE 1 RESEARCH OUTPUTS:
${JSON.stringify(state.phase_1_outputs, null, 2)}

PRODUCT INTELLIGENCE:
${JSON.stringify(state.product_intelligence, null, 2)}

USER INPUT (for origin story — brand story, values):
${JSON.stringify(state.user_input, null, 2)}

NARRATIVE REQUIREMENTS:
1. All 4 story formats must fight the SAME villain — they are different tellings of the same truth
2. The customer is ALWAYS the hero — the brand is the guide or the sword, never the protagonist
3. The origin story must reference a SPECIFIC inciting moment — not a vague "we saw a problem"
4. The contrarian worldview story must be polarizing — someone reading it should disagree (and someone else should feel deeply seen)
5. Every story must reference the before/after from the Specificity Pack

Return ONLY valid JSON matching the system instruction schema.`,

    [AgentID.CAMPAIGN]: `Build the 90-day campaign with a Big Idea at its center.
${buildSpecificityPack(state)}
${buildPsychProfile(state)}
POSITIONING:
${JSON.stringify(state.phase_2_outputs?.positioning, null, 2)}

MESSAGING:
${JSON.stringify(state.phase_2_outputs?.messaging, null, 2)}

NARRATIVE:
${JSON.stringify(state.phase_2_outputs?.narrative, null, 2)}

PHASE 1 RESEARCH OUTPUTS (market context, competitor moves, audience behavior, trends):
${JSON.stringify(state.phase_1_outputs, null, 2)}

USER INPUT (goals, channels, budget context):
${JSON.stringify(state.user_input, null, 2)}

CAMPAIGN REQUIREMENTS:
1. The Big Idea must be a CREATIVE CONCEPT, not a mission statement — it must generate specific content when you ask "what does this produce?"
2. Week-by-week themes must be story themes the AUDIENCE experiences — not production categories like "Education Week"
3. The 3-act arc must have a clear emotional journey — what does the audience FEEL at the end of each act that they didn't at the start?
4. Franchise formats must be specific enough to name — if you can't give it a catchy title, it's not specific enough
5. Act 1 must name the enemy without mentioning the product — all problem, no solution

Return ONLY valid JSON matching the system instruction schema.`,

    [AgentID.CONTENT]: `Design the content system that executes this 90-day campaign at scale.
${buildSpecificityPack(state)}
${buildPsychProfile(state)}
CAMPAIGN STRATEGY (the Big Idea and weekly themes your content must serve):
${JSON.stringify(state.phase_2_outputs?.campaign, null, 2)}

POSITIONING:
${JSON.stringify(state.phase_2_outputs?.positioning, null, 2)}

MESSAGING:
${JSON.stringify(state.phase_2_outputs?.messaging, null, 2)}

PHASE 1 RESEARCH (audience platform behavior, community locations, trends):
${JSON.stringify(state.phase_1_outputs, null, 2)}

USER INPUT (active channels, available time, communication style):
${JSON.stringify(state.user_input, null, 2)}

CONTENT SYSTEM REQUIREMENTS:
1. Pillars are audience NEEDS, not content categories — ask "what recurring problem does this pillar solve?" for each one
2. Every topic idea must be specific and searchable — "7 reasons [specific audience] can't [specific outcome] using [specific tool]" not "tips for better productivity"
3. Every hook in the Hook Library must be written for THIS brand/audience/category — no generic placeholders
4. The Signature Format must be something a competitor could not copy without it feeling inauthentic to them
5. Platform cadence must account for THIS audience's actual behavior — reference the audience research above

Return ONLY valid JSON matching the system instruction schema.`,

    [AgentID.COMMUNITY]: `Map the communities and design the entry protocol for this brand.
${buildSpecificityPack(state)}
${buildPsychProfile(state)}
POSITIONING (what this brand stands for — must align with community entry strategy):
${JSON.stringify(state.phase_2_outputs?.positioning, null, 2)}

PHASE 1 RESEARCH (audience segments, where they gather, what they care about):
${JSON.stringify(state.phase_1_outputs, null, 2)}

USER INPUT (industry, target customer, geography, current channels):
${JSON.stringify(state.user_input, null, 2)}

COMMUNITY REQUIREMENTS:
1. Name ACTUAL communities — specific subreddit names, specific LinkedIn group names, specific Slack workspaces. Search for them. Do not describe categories.
2. Entry protocol must follow the 10:1 rule — 10 genuine contributions for every 1 mention of the product
3. The "never do" list must be specific behaviors, not vague advice like "don't be spammy"
4. Thought leaders must be named individuals with real audiences in this niche — not "industry influencers"
5. Community content ideas must be things the community would screenshot and share — not promotional content in disguise

Return ONLY valid JSON matching the system instruction schema.`,

    [AgentID.PERFORMANCE]: `Build the performance framework for this 90-day strategy.
${buildSpecificityPack(state)}
${buildPsychProfile(state)}
CAMPAIGN STRATEGY (the objectives this framework must measure):
${JSON.stringify(state.phase_2_outputs?.campaign, null, 2)}

CONTENT STRATEGY (the channels and content types being used):
${JSON.stringify(state.phase_3_outputs?.content ?? state.phase_2_outputs?.content, null, 2)}

POSITIONING (what success looks like for this brand):
${JSON.stringify(state.phase_2_outputs?.positioning, null, 2)}

PHASE 1 RESEARCH (market benchmarks, competitor context):
${JSON.stringify(state.phase_1_outputs, null, 2)}

USER INPUT (business stage, goals, current metrics):
${JSON.stringify(state.user_input, null, 2)}

PERFORMANCE FRAMEWORK REQUIREMENTS:
1. The North Star Metric must be a BEHAVIOR, not a business outcome — it's what customers DO that predicts revenue, not revenue itself
2. Leading indicators must be things you can measure TODAY that predict the North Star in 30-60 days
3. Failure signals must be specific: "[metric] below [number] for [timeframe]" — not vague warnings
4. 30/60/90-day targets must be realistic for this business stage with reasoning, not aspirational guesses
5. Experiments must have clear "winning" and "losing" criteria defined BEFORE running them
6. Followers, impressions, and likes are NOT performance metrics — exclude them as primary KPIs

Return ONLY valid JSON matching the system instruction schema.`,
    [AgentID.BRAND_TONE_CURATOR]: `Suggest 5 tones for: ${JSON.stringify(state.phase_2_outputs)}.`,
    [AgentID.DAILY_CONTENT_SCHEDULER]: `Generate Week 1 Posts. 
Tone: ${JSON.stringify(state.selected_tone)}
Strategy: ${JSON.stringify(state.final_plan)}`,
    [AgentID.VISUAL_CONCEPTOR]: `Visual Specs for: ${JSON.stringify(state.execution_layer?.daily_content)}.`,
    [AgentID.IMAGE_ART_DIRECTOR]: `Write cinematic image briefs for these posts.

VISUAL DIRECTION SELECTED BY USER (Checkpoint 5):
${state.checkpoint_feedback?.checkpoint_5
  ? JSON.stringify(state.checkpoint_feedback.checkpoint_5.selected_concept, null, 2)
  : 'No direction selected — choose one of: Bold & Direct (dark/high-contrast), Warm & Human (natural light/candid), or Clean & Precise (minimal/architectural). Document your choice in the palette_rationale.'}

BRAND CONTEXT:
${JSON.stringify({
  product_intelligence: state.product_intelligence,
  positioning: state.phase_2_outputs?.positioning,
  messaging: state.phase_2_outputs?.messaging,
  user_input: state.user_input,
}, null, 2)}

POSTS TO BRIEF (create one CinematicBrief per post):
${JSON.stringify(state.execution_layer?.daily_content ?? state.execution_layer?.final_package?.week_1_content_calendar, null, 2)}

PLATFORM SPECIFICATIONS REFERENCE:
${JSON.stringify(PLATFORM_IMAGE_SPECS, null, 2)}

BASE NEGATIVE PROMPT (include this in every brief, plus category-specific additions):
${IMAGE_NEGATIVE_PROMPT_BASE}

SPECIFICITY PACK (visual content must reinforce these brand pillars):
${buildSpecificityPack(state)}

Return ONLY valid JSON: { "cinematic_briefs": [ ...CinematicBrief objects... ] }`,
    [AgentID.PACKAGE_ASSEMBLER]: `Assemble package: ${JSON.stringify({ 
      strategy: state.final_plan, 
      tone: state.selected_tone, 
      content: state.execution_layer?.daily_content, 
      visuals: state.execution_layer?.visual_concepts 
    })}`,
    [AgentID.UI_RENDERER]: `Render this JSON: ${extraContext}`,
    [AgentID.CONTENT_QUALITY_GATE]: extraContext || 'Evaluate the provided content for quality.',
    [AgentID.PSYCHOLOGICAL_ARCHITECTURE]: `Build the Psychological Architecture for this brand's target customer.

PRODUCT INTELLIGENCE DOSSIER (Phase 0):
${JSON.stringify(state.product_intelligence, null, 2)}

VOICE OF CUSTOMER INSIGHTS:
${JSON.stringify(state.phase_1_outputs?.voc, null, 2)}

AUDIENCE DISCOVERY:
${JSON.stringify(state.phase_1_outputs?.audience, null, 2)}

POSITIONING:
${JSON.stringify(state.phase_2_outputs?.positioning, null, 2)}

MESSAGING:
${JSON.stringify(state.phase_2_outputs?.messaging, null, 2)}

USER INPUT:
${JSON.stringify(state.user_input, null, 2)}

Return ONLY valid JSON with these keys: jobs_to_be_done (functional/emotional/social arrays),
identity_transformation_map (from_identity, to_identity, identity_markers array),
the_villain (string), the_fear (string), moment_of_truth (string),
decision_drivers (primary_driver, secondary_drivers array, blockers array),
content_triggers (array of 6-8 strings).`,
  };

  const needsSearch = SEARCH_GROUNDED_AGENTS.has(agentId as AgentID);

  if (agentId === 'CONTENT_360_ROADMAP') {
    const { systemInstruction, prompt } = get360RoadmapPrompt(state.final_plan, state.selected_tone);
    console.log('[TERMINAL] 📝 Agent prompt length:', prompt.length);
    
    return withRetry(async () => {
      console.log('[TERMINAL] 📡 Calling Gemini API...');
      console.log('[TERMINAL] 📡 Model:', model);
      console.log('[TERMINAL] 📡 Config: responseMimeType=application/json, temp=0.7');
      
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          temperature: 0.7,
        },
      });
      
      console.log('[TERMINAL] ✅ Received response from', agentId);
      console.log('[TERMINAL] 📏 Response length:', response.text?.length || 0);
      console.log('[TERMINAL] 🔍 First 200 chars:', response.text?.substring(0, 200));
      
      const text = response.text || '{}';
      
      // Check if response looks like JSON
      if (!text.trim().startsWith('{') && !text.trim().startsWith('[')) {
        console.error('⚠️ Response does not look like JSON!');
        console.error('Full response:', text);
      }
      
      const result = extractJSON(text);
      
      if (!validateAgentResponse(agentId, result)) {
        throw new Error(`Invalid response from ${agentId}`);
      }
      
      return result;
    });
  }

  if (agentId === 'SINGLE_DAY_CONTENT') {
    const dayNumber = state.day_number || 1;
    const previousDays = state.previous_days || [];
    const styleReference = state.checkpoint_feedback?.style_reference ?? null;
    const { systemInstruction, prompt } = getSingleDayContentPrompt(
      dayNumber,
      previousDays,
      state.selected_tone,
      state.final_plan,
      styleReference
    );
    console.log('📝 Agent prompt length:', prompt.length);
    
    return withRetry(async () => {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          temperature: 0.7,
        },
      });
      
      console.log('✅ Received response from', agentId);
      console.log('📏 Response length:', response.text?.length || 0);
      console.log('🔍 First 200 chars:', response.text?.substring(0, 200));
      
      const text = response.text || '{}';
      
      if (!text.trim().startsWith('{') && !text.trim().startsWith('[')) {
        console.error('⚠️ Response does not look like JSON!');
        console.error('Full response:', text);
      }
      
      const result = extractJSON(text);
      
      if (!validateAgentResponse(agentId, result)) {
        throw new Error(`Invalid response from ${agentId}`);
      }
      
      return result;
    });
  }

  return withRetry(async () => {
    const promptText = prompts[agentId] || "Execute specialized role.";
    console.log('[TERMINAL] 📝 Agent prompt length:', promptText.length);
    console.log('[TERMINAL] 📡 Calling Gemini API...');
    console.log('[TERMINAL] 📡 Model:', model);
    console.log('[TERMINAL] 📡 Config: responseMimeType=application/json, needsSearch:', needsSearch);
    
    // Gemini API does not support responseMimeType (controlled generation) with Google Search tool.
    // When search is needed, omit responseMimeType and parse JSON from the text response.
    const response = await ai.models.generateContent({
      model,
      contents: promptText,
      config: {
        systemInstruction: systemInstructions[agentId],
        ...(needsSearch
          ? { tools: [{ googleSearch: {} }] }
          : { responseMimeType: "application/json" }),
      },
    });

    console.log('[TERMINAL] ✅ Received response from', agentId);
    console.log('[TERMINAL] 📏 Response length:', response.text?.length || 0);
    console.log('[TERMINAL] 🔍 First 200 chars:', response.text?.substring(0, 200));

    const text = response.text || "{}";
    
    if (!text.trim().startsWith('{') && !text.trim().startsWith('[')) {
      console.error('⚠️ Response does not look like JSON!');
      console.error('Full response:', text);
    }
    
    const result = extractJSON(text);
    
    if (!validateAgentResponse(agentId, result)) {
      throw new Error(`Invalid response from ${agentId}`);
    }
    
    return result;
  });
}

export async function compileFinalPlan(state: SharedState): Promise<any> {
  console.log('🤖 Calling compileFinalPlan');
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const model = DEFAULT_GEMINI_MODEL;
  const prompt = `Consolidate into 'strategic_marketing_plan' JSON: ${JSON.stringify({ p1: state.phase_1_outputs, p2: state.phase_2_outputs, p3: state.phase_3_outputs })}`;
  console.log('📝 Prompt length:', prompt.length);
  
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        systemInstruction: "You are a world-class CMO. Consolidate into structured JSON.",
      },
    });
    
    console.log('✅ Received response from compileFinalPlan');
    console.log('📏 Response length:', response.text?.length || 0);
    console.log('🔍 First 200 chars:', response.text?.substring(0, 200));
    
    const text = response.text || "{}";
    
    if (!text.trim().startsWith('{') && !text.trim().startsWith('[')) {
      console.error('⚠️ Response does not look like JSON!');
      console.error('Full response:', text);
    }
    
    const result = extractJSON(text);
    
    if (!validateAgentResponse('compileFinalPlan', result)) {
      throw new Error('Invalid response from compileFinalPlan');
    }
    
    return result;
  });
}

// ========================================
// PLATFORM-SPECIFIC CONTENT GENERATORS
// ========================================

/**
 * GLOBAL TONE & STYLE ENFORCEMENT HELPER
 * Builds concrete, enforceable tone rules for ALL content channels
 * Ensures consistency across Instagram, LinkedIn, Twitter, YouTube, Blog, Email
 */
export const buildVoiceBlock = (selectedTone: any): string => {
  if (!selectedTone || !selectedTone.name) {
    console.log('[TERMINAL] ⚠️ No tone provided, using default professional tone');
    return `
VOICE & STYLE (must-follow):
- Brand tone: Professional (default)
- Writing style: Clear, modern, confident
- Voice: Credible, approachable, value-focused
- Avoid: Jargon, clichés, generic templates
- Keep voice consistent across platforms, adapt only format
`;
  }
  
  const toneName = selectedTone.name;
  const toneKey = toneName.toLowerCase();
  const characteristics = selectedTone.voice_characteristics || [];
  
  console.log('[TERMINAL] 🎭 Building voice block for tone:', toneName);
  console.log('[TERMINAL] ✍️ Voice characteristics:', characteristics.join(', ') || 'N/A');
  
  // Build base enforcement block
  let voiceBlock = `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚡ CRITICAL VOICE & STYLE ENFORCEMENT - ${toneName.toUpperCase()}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

You MUST write in the "${toneName}" tone. This is NON-NEGOTIABLE.
Every hook, body paragraph, and CTA must reflect this voice.
`;
  
  if (characteristics.length > 0) {
    voiceBlock += `\nVoice characteristics: ${characteristics.join(', ')}\n`;
  }
  
  // Tone-specific concrete rules
  if (toneKey.includes('innovative') || toneKey.includes('pioneering')) {
    voiceBlock += `
STYLE RULES for ${toneName}:
✅ Language: Futuristic, confident, crisp, visionary, bold
✅ Frame concepts as NEW category creation or first-principles thinking
✅ Use forward-looking vocabulary: "breakthrough", "reimagine", "disrupt", "pioneer", "frontier", "next-gen", "revolutionary"
✅ Avoid: Generic advice, clichés like "game-changer", conservative framing, safe/cautious language, hedging
✅ Sentence structure: Bold declarative statements, crisp declarations, confident assertions
✅ CTA style: Visionary, forward-looking, action-oriented ("Join the frontier", "Be first", "Lead the shift")
✅ Wit/humor: Light conceptual wit (1 clever analogy max), avoid jokes
✅ Consistency: ALL content (hook, body, CTA) must reflect this pioneering voice
`;
  } else if (toneKey.includes('witty') || toneKey.includes('clever') || toneKey.includes('playful')) {
    voiceBlock += `
STYLE RULES for ${toneName}:
✅ Language: Clever, playful, conversational, sharp, unexpected twists
✅ Use wordplay, surprising analogies, or light irony (1-2 per post max)
✅ Wit should enhance message, not distract—value first, clever second
✅ Avoid: Cringe humor, forced jokes, over-punning, meme-speak, excessive emojis
✅ Sentence structure: Conversational, natural speech patterns, occasional punch lines
✅ CTA style: Playful invitation with a wink ("Ready to break the rules?", "Let's make finance fun")
✅ Balance: Be witty but not silly; clever but not confusing
✅ Consistency: Maintain playful edge throughout (hook, body, CTA)
`;
  } else if (toneKey.includes('professional') || toneKey.includes('authoritative') || toneKey.includes('expert')) {
    voiceBlock += `
STYLE RULES for ${toneName}:
✅ Language: Clear, credible, data-driven, expert, precise, authoritative
✅ Use industry terminology correctly and confidently
✅ Back claims with expertise, research, proven methods, or data points
✅ Avoid: Hype, exaggeration, casual slang, unsubstantiated claims
✅ Sentence structure: Clear declarative statements, logical flow, evidence-based
✅ CTA style: Direct, results-focused, outcome-driven
✅ Wit/humor: Minimal—prioritize clarity and credibility
✅ Consistency: Maintain professional authority throughout
`;
  } else if (toneKey.includes('casual') || toneKey.includes('friendly') || toneKey.includes('conversational')) {
    voiceBlock += `
STYLE RULES for ${toneName}:
✅ Language: Conversational, warm, relatable, approachable, human
✅ Use contractions, natural speech patterns, "you/we" language
✅ Include relatable scenarios or personal touches
✅ Avoid: Formal jargon, corporate-speak, stiff phrasing, pretentiousness
✅ Sentence structure: Short, natural, like talking to a friend
✅ CTA style: Friendly invitation, encouraging, inclusive
✅ Wit/humor: Natural, light, conversational (not forced)
✅ Consistency: Keep warm and approachable throughout
`;
  } else if (toneKey.includes('bold') || toneKey.includes('provocative') || toneKey.includes('contrarian')) {
    voiceBlock += `
STYLE RULES for ${toneName}:
✅ Language: Direct, provocative, challenging, contrarian, bold
✅ Challenge assumptions, question status quo, present unpopular truths
✅ Use strong declarative statements, confident assertions
✅ Avoid: Safe/neutral language, hedging, apologetic tone, both-sides-ism
✅ Sentence structure: Punchy, declarative, powerful
✅ CTA style: Dare, challenge, provoke action ("Ready to break the rules?", "Join the rebellion")
✅ Wit/humor: Sharp, edgy (if appropriate), but not mean-spirited
✅ Consistency: Maintain bold edge throughout
`;
  } else if (toneKey.includes('empathetic') || toneKey.includes('supportive') || toneKey.includes('nurturing')) {
    voiceBlock += `
STYLE RULES for ${toneName}:
✅ Language: Understanding, supportive, validating, human, compassionate
✅ Acknowledge pain points with genuine empathy
✅ Use "we" and "us" to create solidarity and connection
✅ Avoid: Clinical detachment, dismissive language, toxic positivity, hype
✅ Sentence structure: Warm, understanding, patient
✅ CTA style: Supportive, nurturing, inclusive ("Let's do this together", "You've got this")
✅ Wit/humor: Gentle, uplifting (not sarcastic or ironic)
✅ Consistency: Maintain empathetic warmth throughout
`;
  } else {
    // Generic fallback for other tones
    voiceBlock += `
STYLE RULES for ${toneName}:
✅ Write consistently in the "${toneName}" voice throughout ALL content
✅ Match the voice characteristics: ${characteristics.join(', ') || 'as defined above'}
✅ Avoid contradicting or diluting the selected brand tone
✅ Keep tone consistent across hook, body, and CTA
✅ Adapt tone to platform format, but never lose the core voice
`;
  }
  
  voiceBlock += `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;
  
  return voiceBlock;
};

// INSTAGRAM CONTENT GENERATOR
/**
 * Extract hooks from existing Instagram content for anti-repetition
 */
const extractUsedHooks = (existingContent: any[]): string[] => {
  const hooks: string[] = [];
  
  for (const item of existingContent) {
    if (!item.content) continue;
    
    // Prefer explicit hook field
    if (item.content.hook) {
      hooks.push(item.content.hook.trim());
    }
    // Fallback: extract first line from caption
    else if (item.content.caption) {
      const firstLine = item.content.caption.split('\n')[0].trim();
      if (firstLine) {
        hooks.push(firstLine);
      }
    }
  }
  
  return hooks;
};

/**
 * Check if a new hook is too similar to existing hooks
 */
const isDuplicateHook = (newHook: string, usedHooks: string[]): boolean => {
  // Normalize: lowercase, remove punctuation, emojis, extra spaces
  const normalize = (text: string): string => {
    return text
      .toLowerCase()
      .replace(/[\u{1F300}-\u{1F9FF}]/gu, '') // Remove emojis
      .replace(/[^\w\s]/g, '') // Remove punctuation
      .replace(/\s+/g, ' ') // Collapse spaces
      .trim();
  };
  
  const normalizedNew = normalize(newHook);
  
  for (const existingHook of usedHooks) {
    const normalizedExisting = normalize(existingHook);
    
    // Exact match
    if (normalizedNew === normalizedExisting) {
      return true;
    }
    
    // High overlap: check if 70%+ of words are shared
    const newWords = new Set(normalizedNew.split(' '));
    const existingWords = new Set(normalizedExisting.split(' '));
    
    const intersection = [...newWords].filter(word => existingWords.has(word));
    const overlapRatio = intersection.length / Math.max(newWords.size, existingWords.size);
    
    if (overlapRatio > 0.7) {
      return true;
    }
  }
  
  return false;
};

export const generateInstagramContent = async (
  strategy: any,
  selectedTone: any,
  suggestion: any,
  dayNumber?: number,
  strategyId?: string // NEW: Pass strategy ID for DB lookup
) => {
  const model = DEFAULT_GEMINI_MODEL;
  
  // ANTI-REPETITION: Load existing Instagram hooks from DB
  let usedHooks: string[] = [];
  if (strategyId) {
    try {
      console.log('[TERMINAL] 🧠 Novelty guard: Loading existing Instagram hooks...');
      
      // Import db service dynamically to avoid circular dependencies
      const { db } = await import('../src/services/database');
      
      // Fetch all Instagram content for this strategy
      const allContent = await db.content.getByStrategy(strategyId);
      const instagramContent = allContent.filter(
        (item: any) => item.channel_name === 'Instagram' && item.content
      );
      
      usedHooks = extractUsedHooks(instagramContent);
      
      console.log('[TERMINAL] 🧠 Novelty guard: Loaded', usedHooks.length, 'existing IG hooks');
      if (usedHooks.length > 0) {
        console.log('[TERMINAL] 📋 Sample hooks:', usedHooks.slice(0, 3).map(h => h.substring(0, 50) + '...'));
      }
    } catch (error) {
      console.warn('[TERMINAL] ⚠️ Failed to load existing hooks (proceeding without anti-repetition):', error);
    }
  }
  
  // Build novelty constraint block (max 15 hooks to avoid prompt bloat)
  const hooksSample = usedHooks.slice(0, 15);
  const noveltyConstraint = hooksSample.length > 0 
    ? `
⚠️ CRITICAL NOVELTY CONSTRAINT - ANTI-REPETITION GUARD:
The following hooks have ALREADY been used in this campaign. You MUST NOT reuse or paraphrase these:

${hooksSample.map((hook, idx) => `${idx + 1}. "${hook}"`).join('\n')}

REQUIRED EMOTIONAL ANGLES (choose a NEW one):
- Curiosity (spark interest with a question or mystery)
- Relief (promise to solve a painful problem)
- Empowerment (make them feel capable)
- Contrarian insight (challenge common beliefs)
- Social proof (tap into FOMO or community)
- Simplicity (cut through complexity)
- Fear-to-control (acknowledge anxiety, offer mastery)

Your hook MUST:
✅ Use a completely different emotional angle than existing hooks
✅ Start with a fresh phrase structure
✅ Avoid near-synonyms or paraphrases of existing hooks
✅ Be distinctly different from all ${usedHooks.length} previous hooks
`
    : '';
  
  // Extract industry context for visual design
  const industryContext = {
    industry: strategy?.market_analysis?.industry || 'general',
    target_audience: strategy?.audience,
    brand_voice: selectedTone?.name || 'professional',
    positioning: strategy?.positioning,
    competitors: strategy?.differentiation
  };
  
  // Use global voice block builder (consistent across all channels)
  const voiceBlock = buildVoiceBlock(selectedTone);
  
  console.log('[TERMINAL] 🧾 Voice block preview (Instagram):', voiceBlock.substring(0, 200) + '...');
  
  // ─── Sprint 4: Platform-specialist system instruction ───────────────────────
  const systemInstruction = `You are an Instagram content specialist. You create content that performs in the current algorithm — which rewards carousels, saves, and shares over vanity likes, and buries generic "value-add" posts that look like every other account in the feed.

STRATEGIC CONTEXT FROM RESEARCH & STRATEGY:
${JSON.stringify({
  positioning: strategy?.positioning,
  messaging: strategy?.messaging,
  target_audience: strategy?.audience,
  pain_points: strategy?.pain_points,
  unique_value: strategy?.unique_value
}, null, 2)}

${voiceBlock}

BRAND TONE REFERENCE:
${JSON.stringify(selectedTone, null, 2)}

INDUSTRY CONTEXT:
${JSON.stringify(industryContext, null, 2)}

CONTENT BRIEF:
${JSON.stringify(suggestion, null, 2)}

DAY: ${dayNumber || 'Next post'}

${noveltyConstraint}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SPRINT 4 INSTAGRAM SPECIALIST RULES — NON-NEGOTIABLE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

RULE 1 — FORMAT PRIORITY (current algorithm, 2025/2026):
  FIRST CHOICE: Carousel (3-8 slides) — highest save rate, highest reach via algorithmic recommendations
  SECOND CHOICE: Reel (15-30 seconds, scripted) — highest new-follower acquisition
  THIRD CHOICE: Single image with carousel-native caption — only if the content doesn't benefit from slides
  BANNED: Static infographic posts with small font text (not mobile-readable)

Every post output MUST specify which format and why this content benefits from that format.

RULE 2 — HOOK AS STANDALONE CAROUSEL COVER:
The hook (first line / Slide 1 text) is a STANDALONE piece of communication.
It must work without the caption. It must stop the scroll on its own. It must create a curiosity gap or state a specific, surprising claim.

The hook must:
  • Be 1-2 short lines maximum (readable as carousel cover text at small size)
  • Create a tension that the rest of the carousel resolves
  • Be specific to THIS brand and audience — not a generic hook any account could use
  • Contain no filler: not "Did you know", not "Fun fact:", not "We are so excited"

Banned openers (automatic fail):
${INSTAGRAM_BANNED_OPENINGS.map(o => `  ❌ "${o}"`).join('\n')}

RULE 3 — CAROUSEL STRUCTURE (when format = carousel):
  Slide 1 (COVER): Hook — the standalone claim or curiosity gap
  Slide 2: Problem — the specific before state (visceral, not abstract)
  Slides 3-6: Payoff slides — each slide = one specific insight, numbered list item, or step
  Last slide: CTA — one action + brand handle or tagline (not a product pitch)

Each slide = one idea. No slide should require reading the previous slide to understand.
Slide text: maximum 3 short lines per slide. Large font, high contrast.

RULE 4 — CAPTION STRUCTURE:
Line 1: The hook (same as Slide 1 — the standalone claim)
[blank line]
Lines 2-5: Expand on the hook — the specific evidence or story
[blank line]
Lines 6-8: The insight — what this means for THIS audience specifically
[blank line]
CTA: One low-friction action (save, share, reply with specific answer)
[blank line]
Hashtags: 5-10, mix of niche (<100k posts) and mid-size (100k-1M posts) — no vanity tags

RULE 5 — SAVE-WORTHINESS TEST:
Before finalising, ask: "Would a user save this post to return to it later?" If no — it is not specific enough. Saves are the strongest engagement signal in the Instagram algorithm (2025/2026). Tips, checklists, frameworks, and before/after comparisons earn saves. Opinions and announcements do not.

BANNED PHRASES:
${BANNED_PHRASES.slice(0, 20).map(p => `"${p}"`).join(', ')}

2025/2026 VISUAL DESIGN TRENDS (apply to visual concept):
- Text-first carousels: Bold typography on minimal backgrounds outperform busy imagery
- Brand colour consistency: Algorithm rewards recognisable feeds — use brand palette
- 4:5 portrait format over 1:1 square — takes up more feed real estate
- Slide transitions: Design for continuity across slides (repeated design element)
- Text accessibility: Min 32px font, high contrast ratio, no text in corners

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Return JSON:
{
  "platform": "Instagram",
  "content_type": "Carousel | Reel | Single Image",
  "format_rationale": "Why this specific format serves this content best",
  "hook": "Slide 1 / first line — standalone, specific, no banned openers",
  "carousel_slides": [
    { "slide_number": 1, "text": "Cover hook — 1-2 lines max", "visual_note": "Design note for this slide" },
    { "slide_number": 2, "text": "Problem slide text", "visual_note": "Design note" },
    { "slide_number": 3, "text": "Insight/step 1", "visual_note": "Design note" },
    { "slide_number": 4, "text": "Insight/step 2", "visual_note": "Design note" },
    { "slide_number": 5, "text": "Insight/step 3", "visual_note": "Design note" },
    { "slide_number": 6, "text": "CTA slide — one action + brand handle", "visual_note": "Design note" }
  ],
  "caption": "Full caption with blank-line paragraph breaks. Hook first, story second, insight third, CTA fourth, hashtags last.",
  "save_worthiness": "Why a user would save this post to return to later",
  "hashtags": ["nicheTag1", "nicheTag2", "midSizeTag3", "midSizeTag4", "niche5"],
  "best_time_to_post": "Platform-optimal time based on audience timezone",
  "engagement_tip": "One specific action to boost reach in the first 30 minutes after posting",
  "character_count": 0,
  "visual_concept": {
    "layout_style": "text_dominant_carousel | split_screen | full_bleed_photography | branded_template",
    "color_palette": {
      "primary": "#HEX",
      "secondary": "#HEX",
      "accent": "#HEX",
      "background": "#HEX",
      "text": "#HEX",
      "rationale": "Why these colours serve the brand and perform in this category"
    },
    "typography": {
      "headline_font": "Font name — must be mobile-readable at small size",
      "headline_style": "Bold, minimum 32px equivalent, high contrast",
      "body_font": "Font name",
      "body_style": "Regular, minimum 20px equivalent, 1.4 line height",
      "hierarchy": "Cover → Body slides → CTA slide hierarchy"
    },
    "visual_elements": [
      {
        "type": "gradient | pattern | photography | illustration",
        "description": "Specific description of this element",
        "placement": "Slide 1 background / slide border / etc.",
        "purpose": "Why this element improves performance"
      }
    ],
    "imagery": {
      "style": "photography | illustration | 3D_render | typography_only | data_viz",
      "subject": "Specific subject description — castable or drawable",
      "mood": "One specific mood word",
      "treatment": "Colour grading or effect to apply",
      "context_alignment": "Why this visual choice fits the industry and audience"
    },
    "slide_consistency": "The visual element that repeats across all slides to create feed recognition",
    "image_generation_prompt": "Detailed AI image generation prompt for the cover slide (150+ words, no text in image)",
    "implementation_guide": {
      "dimensions": "1080x1350px (4:5 portrait — preferred) or 1080x1080px (1:1 square)",
      "file_format": "PNG for text-heavy slides, JPG for photography",
      "layers": "Background → Photography/Illustration → Brand colour overlay → Text → Brand mark",
      "mobile_check": "Verify all text is readable at 375px width (iPhone minimum)"
    }
  }
}

Make it save-worthy. A generic post that earns 200 likes is worth less than a specific post that earns 50 saves.`;

  // Main generation function with retry logic
  const generateWithRetry = async (retryAttempt: number = 0): Promise<any> => {
    const isRetry = retryAttempt > 0;
    
    // Build prompt with stronger constraint on retry
    const userPrompt = isRetry
      ? 'RETRY: Your previous hook was too similar to existing hooks. Generate a completely DIFFERENT Instagram post with a fresh hook using a NEW emotional angle (contrarian/curiosity/empowerment). Make it scroll-stopping and distinctly different.'
      : 'Create an Instagram post with stunning visual concept that delivers real value, aligns with our positioning, reflects our industry, and follows Instagram best practices. Make it scroll-stopping and actionable.';
    
    if (isRetry) {
      console.log('[TERMINAL] 🔁 Duplicate hook detected, retrying with stronger constraint (attempt', retryAttempt + 1, ')...');
    }
    
    const response = await withRetry(async () => {
      console.log('📡 [TERMINAL] Calling backend Gemini proxy - Model:', model);
      emitGenerationStatus('Generating Instagram content with AI...');
      const apiResponse = await callGeminiBackend(userPrompt, systemInstruction, model);

      console.log('📊 [TERMINAL] Response received, parsing JSON...');
      const responseText = apiResponse.text || '{}';

      try {
        const parsed = JSON.parse(responseText);
        console.log('✅ [TERMINAL] JSON parsed successfully');
        return parsed;
      } catch (error) {
        console.error('❌ [TERMINAL] JSON Parse Error:', error);
        console.error('📝 [TERMINAL] Raw response:', responseText.substring(0, 500));
        throw new Error('Invalid JSON response from AI: ' + responseText.substring(0, 200));
      }
    });
    
    // Post-generation duplicate detection
    if (response.hook && usedHooks.length > 0) {
      const isDuplicate = isDuplicateHook(response.hook, usedHooks);
      
      if (isDuplicate) {
        console.log('[TERMINAL] ⚠️ Duplicate hook detected:', response.hook.substring(0, 60) + '...');
        
        // Retry once with stronger constraint
        if (retryAttempt === 0) {
          console.log('[TERMINAL] 🔁 Retrying generation with stronger novelty constraint...');
          return generateWithRetry(1);
        } else {
          console.log('[TERMINAL] ⚠️ Hook still similar after retry, but proceeding (cost control)');
        }
      } else {
        console.log('[TERMINAL] ✅ Hook is unique (different from', usedHooks.length, 'existing hooks)');
      }
    }
    
    return response;
  };

  return generateWithRetry();
};

// LINKEDIN CONTENT GENERATOR
export const generateLinkedInContent = async (strategy: any, selectedTone: any, suggestion: any) => {
  const model = DEFAULT_GEMINI_MODEL;

  const voiceBlock = buildVoiceBlock(selectedTone);

  console.log('[TERMINAL] 🧾 Voice block preview (LinkedIn):', voiceBlock.substring(0, 200) + '...');

  // ─── Sprint 4: Platform-specialist system instruction ───────────────────────
  const systemInstruction = `You are a LinkedIn content specialist. You write posts that earn comments and reshares — not vanity likes — because they contain a personal story, a specific number, and a closing question no professional can resist answering.

STRATEGIC CONTEXT:
${JSON.stringify({
  positioning: strategy?.positioning,
  messaging: strategy?.messaging,
  industry_insights: strategy?.market_analysis,
  competitive_advantage: strategy?.differentiation
}, null, 2)}

${voiceBlock}

BRAND TONE REFERENCE:
${JSON.stringify(selectedTone, null, 2)}

CONTENT BRIEF:
${JSON.stringify(suggestion, null, 2)}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SPRINT 4 LINKEDIN SPECIALIST RULES — NON-NEGOTIABLE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

RULE 1 — MANDATORY HOOK FORMAT (first 2 lines must be chosen from these 5):
${LINKEDIN_HOOK_FORMATS.map((f, i) => `  ${i + 1}. ${f}`).join('\n')}

The hook format used MUST be named in the output (hook_format field).
Generic openers like "I am excited to announce" are an automatic fail.

RULE 2 — PERSONAL STORY REQUIREMENT:
Every post must contain a first-person story arc (even if brief). The story must include:
  • A specific BEFORE state — what the world or situation actually looked like
  • A TURNING POINT — the specific moment, decision, or realisation
  • A specific AFTER state — what changed (measured in numbers where possible)
LinkedIn readers can smell a generic case study. Use "I", not "businesses".

RULE 3 — VULNERABILITY HOOK:
The hook must show a moment of honest difficulty, failure, or contradiction — not achievement.
Achievement posts get skimmed. Vulnerability posts get comments.
"I failed at X for 2 years" beats "I am proud to share my success in X."

RULE 4 — SPECIFIC NUMBER REQUIREMENT:
The post must include at least one specific number. Not "many years" — "3 years". Not "significant revenue" — "$47k". Not "most of my clients" — "11 of my last 12 clients".
If no verified number exists, use a ratio, time, or percentage from lived experience.

RULE 5 — CLOSING QUESTION REQUIREMENT:
The final line (before hashtags) must be a specific, polarising question that professionals in this industry will feel compelled to answer. Not "What do you think?" — a question with a clear point of view that invites disagreement or personal experience.
Example: "Have you ever done [specific thing]? Or did you take a different route?"

RULE 6 — STRUCTURE (non-negotiable):
Line 1: Hook (must be from one of the 5 mandatory formats)
Line 2: Second sentence that deepens the hook — do NOT explain, continue the tension

[blank line]

[Story body — 3-6 short paragraphs, 1-3 sentences each]
[Insight/lesson — the one thing they take away]
[Application — one specific action they can take this week]

[blank line]

[Closing question — specific, polarising, invites personal experience]

[blank line]

[3-5 hashtags — professional, niche-relevant, no vanity tags]

BANNED LINKEDIN PHRASES (automatic fail):
${[...BANNED_PHRASES.slice(0, 15), ...LINKEDIN_BANNED_PHRASES.slice(0, 10)].map(p => `  ❌ "${p}"`).join('\n')}

CHARACTER LIMIT: 3000 characters maximum. Under 1500 is often better.
EMOJI: Maximum 1, only if it enhances meaning. Zero is fine.
HASHTAGS: 3-5, niche-specific, not vanity (#entrepreneur, #mindset are banned).

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Return JSON:
{
  "platform": "LinkedIn",
  "content_type": "Thought Leadership Post",
  "hook_format": "Which of the 5 mandatory hook formats was used",
  "vulnerability_element": "The specific moment of difficulty or failure included in the hook",
  "specific_number_used": "The exact number and what it measures",
  "closing_question": "The final polarising question (copy it here separately for reference)",
  "post_text": "Full post with blank-line paragraph breaks exactly as it should appear on LinkedIn",
  "hook": "First 2 lines only",
  "hashtags": ["NicheTag1", "NicheTag2", "NicheTag3"],
  "best_time_to_post": "Tuesday–Thursday, 7:30–9:00 AM or 12:00–1:00 PM target timezone",
  "engagement_prediction": "Why this post will earn comments, not just likes",
  "character_count": 0
}

Make it human, specific, and impossible to skim. The reader should finish it thinking 'this person gets it.'`;

  emitGenerationStatus('Generating LinkedIn content with AI...');
  return withRetry(async () => {
    const response = await callGeminiBackend(
      'Create a LinkedIn post using one of the 5 mandatory hook formats. It must include a personal story arc with a specific number, a vulnerability hook, and a polarising closing question. No banned phrases. Under 1500 characters is preferred.',
      systemInstruction,
      model
    );

    const responseText = response.text || '{}';

    // Try direct JSON parse first (backend enforces responseMimeType: 'application/json')
    let parsed: any;
    try {
      parsed = JSON.parse(responseText);
    } catch (_) {
      // Fall back to extractJSON for resilience (handles markdown code fences etc.)
      parsed = extractJSON(responseText);
    }

    // Validate that the result is a proper content object with required post_text field.
    // extractJSON can fall back to array extraction (e.g. returning just the hashtags
    // array) when the full JSON fails to parse — that would cause a blank modal.
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !parsed.post_text) {
      console.error('[TERMINAL] ❌ LinkedIn content missing post_text. Raw response (first 300 chars):', responseText.substring(0, 300));
      throw new Error('LinkedIn content generation returned incomplete data (missing post_text). Retrying...');
    }

    console.log('[TERMINAL] ✅ LinkedIn content validated — post_text present, length:', parsed.post_text.length);
    return parsed;
  });
};

// TWITTER CONTENT GENERATOR
export const generateTwitterContent = async (strategy: any, selectedTone: any, suggestion: any, contentType: 'tweet' | 'thread' | 'daily_tweets' = 'daily_tweets') => {
  const model = DEFAULT_GEMINI_MODEL;

  const voiceBlock = buildVoiceBlock(selectedTone);

  console.log('[TERMINAL] 🧾 Voice block preview (Twitter):', voiceBlock.substring(0, 200) + '...');

  // ─── Sprint 4: Platform-specialist system instruction ───────────────────────
  const systemInstruction = `You are a Twitter/X content specialist. You do not write generic social media copy — you write tweets that earn clicks, replies, and shares because they are specific, surprising, and native to the platform.

STRATEGIC CONTEXT:
${JSON.stringify({
  positioning: strategy?.positioning,
  key_messages: strategy?.messaging,
  hot_takes: strategy?.differentiation
}, null, 2)}

${voiceBlock}

BRAND TONE REFERENCE:
${JSON.stringify(selectedTone, null, 2)}

CONTENT BRIEF:
${JSON.stringify(suggestion, null, 2)}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SPRINT 4 TWITTER/X SPECIALIST RULES — NON-NEGOTIABLE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

RULE 1 — MANDATORY HOOK FORMAT:
Every tweet or first tweet in a thread MUST use one of these 6 formats:
${TWITTER_HOOK_FORMATS.map((f, i) => `  ${i + 1}. ${f}`).join('\n')}

The hook format used MUST be named in the output (hook_format field).

RULE 2 — BANNED OPENINGS (automatic fail):
${TWITTER_BANNED_OPENINGS.map(o => `  ❌ "${o}"`).join('\n')}
If your tweet starts with any of these, it is rejected. Rewrite.

RULE 3 — CONTRARIAN ANGLE REQUIREMENT:
Every tweet or thread must challenge at least one assumption the target audience currently holds. Not a vague disagreement — a specific, arguable claim that a competitor or the status quo would publicly push back on.

RULE 4 — SPECIFIC FACT REQUIREMENT:
Every tweet or thread must contain at least one of:
  • A specific number (not a round estimate)
  • A named competitor, product, or person
  • A verbatim phrase the target audience actually uses
  • A before/after that is viscerally specific, not abstract

RULE 5 — 280-CHARACTER HARD LIMIT:
Every individual tweet must be ≤280 characters. Not approximately. Count precisely.

RULE 6 — HASHTAG MAXIMUM:
1 hashtag maximum per tweet. If none adds reach, use zero. Hashtag spam kills impressions.

BANNED PHRASES (never appear in any tweet):
${BANNED_PHRASES.slice(0, 20).map(p => `"${p}"`).join(', ')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${contentType === 'thread' ? `
THREAD FORMAT:
1. Hook tweet — uses one of the 6 mandatory formats. No "Thread:" opener.
2. Setup — the specific context or problem (1 tweet)
3. Main points — 3-6 tweets, each one standalone idea, each with a specific fact
4. Contrarian conclusion — the one thing the reader will remember
5. CTA — one clear, low-friction action

Return JSON:
{
  "platform": "Twitter",
  "content_type": "Thread",
  "hook_format": "Name of the hook format used from the 6 mandatory formats",
  "contrarian_claim": "The specific assumption this thread challenges",
  "specific_fact_used": "The specific number, name, or verbatim phrase used",
  "tweets": [
    "1/ [Hook tweet using one of the 6 formats]",
    "2/ [Context — specific, not vague]",
    "3/ [Main point 1 — one idea, one specific fact]",
    "4/ [Main point 2]",
    "5/ [Contrarian conclusion]",
    "6/ [CTA — one action, low friction]"
  ],
  "thread_title": "If someone saw only this summary, would they click? Write it so they would.",
  "hashtags": ["one_max"],
  "engagement_hook": "The question or statement that provokes replies — must be specific, not generic"
}
` : `
DAILY TWEETS (3 variations):
Create 3 standalone tweets on the same theme from the brief. Each uses a DIFFERENT hook format from the 6 mandatory formats. All 3 must contain a contrarian angle and a specific fact.

Return JSON:
{
  "platform": "Twitter",
  "content_type": "Daily Tweets",
  "theme": "The specific contrarian claim all 3 tweets argue from different angles",
  "daily_tweets": [
    {
      "tweet_text": "First tweet — must be ≤280 chars, no banned openings",
      "character_count": 0,
      "hook_format": "Which of the 6 mandatory hook formats this uses",
      "contrarian_angle": "The specific assumption this tweet challenges",
      "specific_fact": "The number/name/verbatim phrase used"
    },
    {
      "tweet_text": "Second tweet — different hook format, different angle on same theme",
      "character_count": 0,
      "hook_format": "Which of the 6 mandatory hook formats this uses",
      "contrarian_angle": "The specific assumption this tweet challenges",
      "specific_fact": "The number/name/verbatim phrase used"
    },
    {
      "tweet_text": "Third tweet — different hook format again, delivers strongest specific fact",
      "character_count": 0,
      "hook_format": "Which of the 6 mandatory hook formats this uses",
      "contrarian_angle": "The specific assumption this tweet challenges",
      "specific_fact": "The number/name/verbatim phrase used"
    }
  ],
  "hashtags": ["one_max_or_empty"],
  "engagement_hook": "The question or provocation that will drive replies — must be specific"
}
`}

Make it native, punchy, and impossible to mistake for any other brand. Ready to post.`;

  emitGenerationStatus('Generating Twitter/X content with AI...');
  return withRetry(async () => {
    const twitterPrompt = contentType === 'thread'
      ? `Create a thread that uses one of the 6 mandatory hook formats, challenges a specific industry assumption with a contrarian claim, and includes at least one specific fact per tweet. Do not open with "Thread:" or any banned opener.`
      : `Create 3 daily tweets each using a different mandatory hook format from the 6 provided. Each must contain a contrarian angle AND a specific fact. No banned openings. No hashtag spam. ≤280 chars each.`;
    const response = await callGeminiBackend(twitterPrompt, systemInstruction, model);
    return extractJSON(response.text || '{}');
  });
};

// YOUTUBE CONTENT GENERATOR
export const generateYouTubeContent = async (strategy: any, selectedTone: any, suggestion: any, videoType: 'long' | 'short' = 'long') => {
  const model = DEFAULT_GEMINI_MODEL;
  
  // Use global voice block builder (consistent across all channels)
  const voiceBlock = buildVoiceBlock(selectedTone);
  
  console.log('[TERMINAL] 🧾 Voice block preview (YouTube):', voiceBlock.substring(0, 200) + '...');
  
  const systemInstruction = `You are a YouTube content strategist creating ${videoType === 'long' ? 'full video scripts' : 'YouTube Shorts scripts'}.

STRATEGIC CONTEXT:
${JSON.stringify({
  positioning: strategy?.positioning,
  value_proposition: strategy?.messaging,
  audience_pain_points: strategy?.pain_points,
  solutions: strategy?.solutions
}, null, 2)}

${voiceBlock}

BRAND TONE REFERENCE (for context):
${JSON.stringify(selectedTone, null, 2)}

CONTENT BRIEF:
${JSON.stringify(suggestion, null, 2)}

${videoType === 'long' ? `
YOUTUBE LONG-FORM VIDEO BEST PRACTICES:
- First 30 seconds decide if people stay
- Hook in first 5 seconds
- Pattern interrupt every 90 seconds
- Timestamps for key sections
- 8-15 minutes is sweet spot
- Strong CTA at end
- SEO-optimized title and description

VIDEO STRUCTURE:
1. Hook (0:00-0:05) - grab attention
2. Intro (0:05-0:30) - what they'll learn
3. Main content (chapters with timestamps)
4. Recap (last 90 seconds)
5. CTA (subscribe, comment, next video)

Return JSON:
{
  "platform": "YouTube",
  "content_type": "Video Script",
  "video_title": "Clickable but not clickbait (60 chars max)",
  "hook_script": "First 5 seconds verbatim",
  "intro_script": "First 30 seconds after hook",
  "main_sections": [
    {
      "timestamp": "1:00",
      "section_title": "Chapter name",
      "script": "What to say",
      "b_roll_notes": "Visual suggestions"
    }
  ],
  "outro_script": "Last 90 seconds + CTA",
  "description": "SEO-optimized description with timestamps",
  "thumbnail_concept": "What thumbnail should show",
  "seo_tags": ["keyword1", "keyword2"],
  "estimated_length": "12 minutes"
}
` : `
YOUTUBE SHORTS BEST PRACTICES:
- 15-60 seconds max
- Hook in first 1 second
- Vertical format (9:16)
- Fast-paced
- Strong visual hook
- Text overlays
- Trending audio optional
- End with question or CTA

SHORTS STRUCTURE:
1. Hook (0:00-0:01) - visual + audio
2. Value delivery (0:01-0:45)
3. CTA (0:45-0:60)

Return JSON:
{
  "platform": "YouTube",
  "content_type": "Shorts",
  "video_title": "Short, punchy (40 chars max)",
  "script": "Full script with timing notes",
  "hook": "First second",
  "visual_directions": "Shot-by-shot breakdown",
  "text_overlays": ["Text to show on screen"],
  "audio_suggestions": "Music/sound style",
  "cta": "End screen CTA",
  "estimated_length": "45 seconds"
}
`}

Make it engaging, valuable, and optimized for YouTube algorithm.`;

  emitGenerationStatus('Generating YouTube content with AI...');
  return withRetry(async () => {
    const response = await callGeminiBackend(
      `Create a YouTube ${videoType === 'long' ? 'video' : 'Short'} script that hooks viewers, delivers value, and drives watch time.`,
      systemInstruction,
      model
    );
    return extractJSON(response.text || '{}');
  });
};

// BLOG POST GENERATOR
export const generateBlogContent = async (strategy: any, selectedTone: any, suggestion: any) => {
  const model = DEFAULT_GEMINI_MODEL;

  const voiceBlock = buildVoiceBlock(selectedTone);

  console.log('[TERMINAL] 🧾 Voice block preview (Blog):', voiceBlock.substring(0, 200) + '...');

  // ─── Sprint 4: Platform-specialist system instruction ───────────────────────
  const systemInstruction = `You are a specialist SEO blog writer who ranks articles by combining skyscraper structure with a contrarian angle that forces readers to finish. You do not write "comprehensive guides" full of generic advice — you write the post that makes every other article on the topic feel thin.

STRATEGIC CONTEXT:
${JSON.stringify({
  positioning: strategy?.positioning,
  expertise_areas: strategy?.expertise,
  target_keywords: strategy?.seo_opportunities,
  audience_questions: strategy?.pain_points
}, null, 2)}

${voiceBlock}

BRAND TONE REFERENCE:
${JSON.stringify(selectedTone, null, 2)}

CONTENT BRIEF:
${JSON.stringify(suggestion, null, 2)}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SPRINT 4 BLOG SPECIALIST RULES — NON-NEGOTIABLE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

RULE 1 — SEO-FIRST HEADLINE FORMULA:
The title must follow one of these proven SEO structures:
  • [Number] [Things/Reasons/Ways] [Specific Audience] [Specific Outcome] (Without [Common Assumption])
  • Why [Widely Believed Claim] Is Wrong — And What to Do Instead
  • The [Adjective] Truth About [Topic] (That [Industry] Doesn't Want You to Know)
  • How [Specific Person/Type] [Achieved Specific Outcome] in [Specific Time] by [Doing Counterintuitive Thing]
  • [Specific Outcome]: A [Year] Guide for [Specific Audience] Who [Specific Situation]

The title MUST contain the primary keyword naturally. It must create a curiosity gap or contrarian tension. Test: if the title could describe a generic blog post on this topic, rewrite it.

RULE 2 — CONTRARIAN ANGLE OPENER (mandatory first paragraph):
The introduction must open with the contrarian angle — a specific, arguable claim that contradicts what most articles on this topic say.
NOT "In this article, we will cover..." — that opener is banned.
NOT "Are you looking for..." — that opener is banned.
The first sentence must state a position that makes readers think "wait, is that right?" The rest of the introduction delivers the evidence that makes them read on.

Banned openers (automatic fail):
${BLOG_BANNED_OPENINGS.map(o => `  ❌ "${o}"`).join('\n')}

RULE 3 — MINIMUM 3 STATISTICS:
The post must include a minimum of 3 specific statistics, each with a named source. The statistics must be:
  • Relevant to the argument being made (not padding)
  • Specific (not round estimates)
  • Attributed to a real source (study, report, data provider, named publication)
  • Placed within the body text where they are most persuasive — not dumped in a list

If no real statistics are available from the brief, include placeholder citations in [brackets] that the writer should verify before publishing.

RULE 4 — SKYSCRAPER STRUCTURE:
The article must be longer, more specific, and more actionable than any competing article on this keyword. Structure:

  INTRODUCTION (hook + contrarian claim + what reader gets by the end)
  H2: [The specific problem — name the enemy explicitly]
    • Why the common approach fails (with evidence)
    • The cost of the status quo (specific statistic)
  H2: [The contrarian framework or insight]
    • The one thing most guides get wrong (specific)
    • What actually works (with specific example or case study)
  H2: [Step-by-step application]
    • Numbered, specific, actionable steps
    • Each step is something the reader can do THIS WEEK
  H2: [Common mistakes and how to avoid them]
    • Specific mistakes with specific consequences
    • Not generic warnings
  H2: [Proof — case study or evidence section]
    • Real or hypothetical example that validates the framework
    • Minimum one statistic
  CONCLUSION: Restate the contrarian claim. One clear CTA.

RULE 5 — WORD COUNT:
Minimum 1,800 words. Target 2,200–2,800 for competitive keywords.
Every word earns its place — no padding, no repetition, no filler phrases.

BANNED PHRASES (never appear in the post):
${BANNED_PHRASES.slice(0, 20).map(p => `"${p}"`).join(', ')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Return JSON:
{
  "platform": "Blog",
  "content_type": "SEO Article",
  "headline_formula_used": "Which of the 5 headline formulas was used",
  "contrarian_claim": "The specific arguable position this article takes",
  "title": "Final SEO-optimised title using the chosen formula",
  "meta_description": "Under 160 characters, contains primary keyword, creates curiosity gap",
  "target_keyword": "Primary keyword — exact phrase as a reader would type it",
  "secondary_keywords": ["semantically related phrase 1", "phrase 2", "phrase 3"],
  "introduction": "Opening paragraphs — starts with contrarian claim, no banned openers",
  "statistics": [
    { "stat": "The specific statistic", "source": "Named source", "placement": "Which section this goes in" },
    { "stat": "Second statistic", "source": "Named source", "placement": "Section" },
    { "stat": "Third statistic", "source": "Named source", "placement": "Section" }
  ],
  "sections": [
    {
      "heading": "H2 heading — specific, not generic",
      "content": "Section content — minimum 200 words, specific, actionable",
      "subsections": [
        { "heading": "H3 heading if needed", "content": "Subsection content" }
      ]
    }
  ],
  "conclusion": "Restates contrarian claim + one clear CTA (what the reader does next)",
  "internal_link_opportunities": ["Topic this brand should have another article on", "Another related topic"],
  "external_sources_to_cite": ["Named authoritative source for statistic 1", "Named source 2"],
  "estimated_word_count": 2200,
  "estimated_read_time": "9 minutes",
  "seo_notes": "Specific on-page SEO recommendations for this article"
}

Write a post that makes the reader feel the other articles on this topic were wasting their time.`;

  emitGenerationStatus('Generating blog content with AI...');
  return withRetry(async () => {
    const response = await callGeminiBackend(
      'Create a skyscraper blog post using the SEO headline formula, opening with a contrarian claim (no banned openers), including minimum 3 attributed statistics, and using the full skyscraper structure. Every section must be more specific and actionable than the competition.',
      systemInstruction,
      model
    );
    return extractJSON(response.text || '{}');
  });
};

// EMAIL CONTENT GENERATOR
export const generateEmailContent = async (strategy: any, selectedTone: any, suggestion: any, emailType: 'newsletter' | 'campaign' = 'newsletter') => {
  const model = DEFAULT_GEMINI_MODEL;
  
  // Use global voice block builder (consistent across all channels)
  const voiceBlock = buildVoiceBlock(selectedTone);
  
  console.log('[TERMINAL] 🧾 Voice block preview (Email):', voiceBlock.substring(0, 200) + '...');
  
  const systemInstruction = `You are an email marketing specialist creating high-converting ${emailType} emails.

STRATEGIC CONTEXT:
${JSON.stringify({
  positioning: strategy?.positioning,
  value_proposition: strategy?.messaging,
  audience_profile: strategy?.audience,
  conversion_goals: strategy?.goals
}, null, 2)}

${voiceBlock}

BRAND TONE REFERENCE (for context):
${JSON.stringify(selectedTone, null, 2)}

CONTENT BRIEF:
${JSON.stringify(suggestion, null, 2)}

EMAIL BEST PRACTICES:
- Subject line: 40-50 chars, create curiosity
- Preview text: 85-100 chars, complement subject
- Personalization where possible
- One primary CTA
- Mobile-optimized (60% open on mobile)
- Clear value proposition above fold
- Scannable format (short paragraphs, bullets)
- P.S. works for additional CTA

${emailType === 'newsletter' ? `
NEWSLETTER STRUCTURE:
1. Subject line (curiosity + value)
2. Preview text (expand on subject)
3. Header/Greeting (personal)
4. Main content (2-3 key stories/tips)
5. Primary CTA
6. Footer/P.S.

Return JSON:
{
  "platform": "Email",
  "content_type": "Newsletter",
  "subject_line": "Compelling subject under 50 chars",
  "preview_text": "Expands on subject, 85-100 chars",
  "greeting": "Hi [Name],",
  "content_blocks": [
    {
      "section_title": "Story/Tip 1",
      "content": "Engaging content",
      "cta_text": "Optional CTA",
      "cta_link": "URL placeholder"
    }
  ],
  "primary_cta": "Main call to action",
  "ps_note": "P.S. additional message",
  "estimated_read_time": "2 minutes"
}
` : `
CAMPAIGN EMAIL STRUCTURE:
1. Subject line (benefit-focused)
2. Preview text (urgency/value)
3. Opening hook
4. Problem statement
5. Solution presentation
6. Social proof/benefits
7. Strong CTA (repeated 2-3 times)
8. Risk reversal

Return JSON:
{
  "platform": "Email",
  "content_type": "Campaign",
  "subject_line": "Benefit-driven subject",
  "preview_text": "Creates urgency",
  "opening_hook": "Attention-grabbing first line",
  "body_content": "Full email body",
  "cta_primary": "Main CTA button text",
  "cta_secondary": "Secondary CTA if needed",
  "social_proof": "Testimonial or stat",
  "risk_reversal": "Guarantee or easy out",
  "ps_note": "P.S. urgency or bonus"
}
`}

Make it compelling, action-oriented, and conversion-focused.`;

  emitGenerationStatus('Generating email content with AI...');
  return withRetry(async () => {
    const response = await callGeminiBackend(
      `Create ${emailType === 'newsletter' ? 'a newsletter' : 'a campaign email'} that engages subscribers and drives clicks.`,
      systemInstruction,
      model
    );
    return extractJSON(response.text || '{}');
  });
};

// ============================================
// SPRINT 4 — PSYCHOLOGICAL ARCHITECTURE AGENT
// ============================================

/**
 * Sprint 4: Psychological Architecture Agent
 * Maps the deep psychological forces driving customer behaviour.
 * Output: PsychologicalProfile (JTBD, identity transformation, villain, fear, moment of truth).
 * Injected into all platform-specialist content generators as mandatory context.
 *
 * @param state  SharedState (product_intelligence, voc_insights, phase_1_outputs, phase_2_outputs)
 * @returns      PsychologicalProfile
 */
export async function runPsychologicalArchitecture(
  state: SharedState
): Promise<import('../types').PsychologicalProfile> {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const model = DEFAULT_GEMINI_MODEL;

  const systemInstruction = `You are a Psychological Architecture strategist trained in Clayton Christensen's Jobs-to-Be-Done theory, the Four Forces of Progress framework, and identity transformation marketing.

Your job: Map the deep psychological forces that drive — and block — the customer's decision to adopt this product.

Surface-level marketing talks about features and benefits. Psychological Architecture goes deeper: it maps the invisible forces that explain why someone REALLY buys (or doesn't). These forces power every piece of platform content — a tweet's contrarian hook, a LinkedIn vulnerability opener, a blog's feared outcome.

FRAMEWORK 1 — JOBS TO BE DONE (Clayton Christensen):
Customers don't buy products — they hire them to get a job done. Map 3 scalar jobs:
• functional_job: The practical task. One sentence: "I need to [do X]."
• emotional_job: The feeling they want to achieve or eliminate. One sentence: "I want to feel [emotion]."
• social_job: How using this product changes how others see them. One sentence: "I want to be seen as [identity]."

FRAMEWORK 2 — IDENTITY TRANSFORMATION:
Every purchase is a vote for who the customer is becoming. Map:
• from_identity: Who they are RIGHT NOW (specific, visceral, the identity they're escaping)
• to_identity: Who they become AFTER (specific, aspirational)
• transformation_moment: The exact moment they realise the change has happened
• identity_statement: One quotable sentence: "I went from ___ to ___."

FRAMEWORK 3 — THE VILLAIN, FEAR, MOMENT OF TRUTH:
• the_villain: The specific systemic force, bad idea, or broken norm the product fights. Name it precisely.
• the_fear: The specific psychological fear preventing adoption — in the exact words the customer uses internally.
• the_moment_of_truth: The trigger event that finally makes them buy. A BEFORE moment, not the discovery of the product.

FRAMEWORK 4 — FOUR FORCES OF PROGRESS (Bob Moesta):
Map 4 forces with 3-4 specific, concrete strings each:
• push_forces: Pain pushing them AWAY from the status quo (what's broken/frustrating about how they do it now)
• pull_forces: What ATTRACTS them toward this product (the dream outcome, the identity upgrade)
• anxiety_forces: Doubts preventing purchase (what they worry will go wrong if they switch)
• habit_forces: Status-quo habits pulling them BACK from change (comfort, sunk cost, inertia)

FRAMEWORK 5 — CONTENT FRAMES:
How to frame content at each funnel stage:
• for_awareness: The psychological lever for top-of-funnel (name the pain or villain without mentioning the product)
• for_consideration: The frame for mid-funnel (why THIS product specifically resolves their push force)
• for_decision: The frame for bottom-of-funnel (eliminate the top anxiety force with proof)

CRITICAL: Your response MUST be valid JSON and nothing else.

Return this exact JSON structure:
{
  "jobs_to_be_done": {
    "functional_job": "I need to [specific practical outcome] — one sentence.",
    "emotional_job": "I want to feel [specific emotion] — one sentence.",
    "social_job": "I want to be seen as [specific identity signal] — one sentence."
  },
  "identity_transformation_map": {
    "from_identity": "Who they are RIGHT NOW — specific, visceral, the exact state they want to escape.",
    "to_identity": "Who they become AFTER — specific, aspirational, concrete.",
    "transformation_moment": "The exact moment they realise the change has happened (specific action + specific feeling).",
    "identity_statement": "I went from ___ to ___. — one quotable sentence the customer could say."
  },
  "the_villain": "The specific systemic force, bad idea, or broken norm the product fights. Named precisely — not a competitor, a systemic force.",
  "the_fear": "The specific psychological fear preventing adoption — in the exact internal words the customer uses.",
  "the_moment_of_truth": "The trigger event that makes them finally buy — a BEFORE moment, specific and vivid.",
  "push_forces": [
    "Specific pain pushing them away from status quo 1",
    "Pain 2",
    "Pain 3"
  ],
  "pull_forces": [
    "Specific attraction pulling them toward this product 1",
    "Pull 2",
    "Pull 3"
  ],
  "anxiety_forces": [
    "Specific doubt preventing purchase 1 (what they fear will go wrong)",
    "Anxiety 2",
    "Anxiety 3"
  ],
  "habit_forces": [
    "Specific status-quo habit pulling them back from change 1",
    "Habit 2",
    "Habit 3"
  ],
  "content_frames": {
    "for_awareness": "The psychological lever for top-of-funnel content — name the pain or villain without mentioning the product.",
    "for_consideration": "The frame for mid-funnel — why THIS product specifically resolves their top push force.",
    "for_decision": "The frame for bottom-of-funnel — eliminate the top anxiety force with a specific proof point."
  }
}`;

  const prompt = `Build the Psychological Architecture for this brand's target customer.

PRODUCT INTELLIGENCE DOSSIER (Phase 0):
${JSON.stringify(state.product_intelligence, null, 2)}

VOICE OF CUSTOMER INSIGHTS (verbatim customer language):
${JSON.stringify(state.phase_1_outputs?.voc, null, 2)}

AUDIENCE DISCOVERY (segments and communities):
${JSON.stringify(state.phase_1_outputs?.audience, null, 2)}

POSITIONING (the transformation the brand promises):
${JSON.stringify(state.phase_2_outputs?.positioning, null, 2)}

MESSAGING (what the brand says and to whom):
${JSON.stringify(state.phase_2_outputs?.messaging, null, 2)}

USER INPUT:
${JSON.stringify(state.user_input, null, 2)}

Return ONLY valid JSON matching the schema above.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.7,
      },
    });

    const result = extractJSON(response.text || '{}');
    return result as import('../types').PsychologicalProfile;
  } catch (e) {
    logger.warn('[PsychologicalArchitecture] Failed to run agent:', e);
    return {
      jobs_to_be_done: { functional_job: '', emotional_job: '', social_job: '' },
      identity_transformation_map: { from_identity: '', to_identity: '', transformation_moment: '', identity_statement: '' },
      the_villain: state.product_intelligence?.the_enemy ?? '',
      the_fear: '',
      the_moment_of_truth: '',
      push_forces: [],
      pull_forces: [],
      anxiety_forces: [],
      habit_forces: [],
      content_frames: { for_awareness: '', for_consideration: '', for_decision: '' },
    };
  }
}

// ============================================
// SPRINT 4 — CHECKPOINT 1 ENHANCEMENT
// ============================================

/**
 * Sprint 4: Wire Checkpoint 1 (Research Validation) corrections back into the
 * Product Intelligence dossier so downstream agents receive corrected data.
 *
 * - Removed competitors are stripped from the competitor output
 * - Added competitors are appended (marked as user-added, unverified)
 * - Audience corrections are appended to target_customer_language
 *
 * Returns an updated copy of the state — does not mutate the original.
 */
export function applyCP1CorrectionsToState(state: SharedState): SharedState {
  const cp1 = state.checkpoint_feedback?.checkpoint_1;
  if (!cp1) return state;

  const updatedState: SharedState = {
    ...state,
    phase_1_outputs: { ...state.phase_1_outputs },
    product_intelligence: state.product_intelligence ? { ...state.product_intelligence } : null,
  };

  // Strip removed competitors
  if (
    cp1.removed_competitors.length > 0 &&
    updatedState.phase_1_outputs?.competitor?.direct_competitors
  ) {
    updatedState.phase_1_outputs = {
      ...updatedState.phase_1_outputs,
      competitor: {
        ...updatedState.phase_1_outputs.competitor,
        direct_competitors: updatedState.phase_1_outputs.competitor.direct_competitors.filter(
          (c: { name: string }) => !cp1.removed_competitors.includes(c.name)
        ),
      },
    };
    logger.debug('[CP1] Removed competitors:', cp1.removed_competitors);
  }

  // Append user-added competitors (unverified)
  if (cp1.additional_competitors?.trim()) {
    const additionalNames = cp1.additional_competitors
      .split(/[,\n]/)
      .map((s: string) => s.trim())
      .filter(Boolean);

    if (additionalNames.length > 0 && updatedState.phase_1_outputs?.competitor) {
      const newEntries = additionalNames.map((name: string) => ({
        name,
        description: 'Added by user at Checkpoint 1 — not yet AI-researched',
        website_url: '',
        unverified: true,
        strengths: [],
        weaknesses: [],
        market_position: 'User-flagged competitor',
        specific_weakness_to_exploit: 'Requires research',
      }));

      updatedState.phase_1_outputs = {
        ...updatedState.phase_1_outputs,
        competitor: {
          ...updatedState.phase_1_outputs.competitor,
          direct_competitors: [
            ...(updatedState.phase_1_outputs.competitor.direct_competitors ?? []),
            ...newEntries,
          ],
        },
      };
      logger.debug('[CP1] Appended user-added competitors:', additionalNames);
    }
  }

  // Inject audience corrections into Product Intelligence dossier
  if (cp1.audience_corrections?.trim() && updatedState.product_intelligence) {
    const correctionEntry = `[User correction at CP1]: ${cp1.audience_corrections.trim()}`;
    updatedState.product_intelligence = {
      ...updatedState.product_intelligence,
      target_customer_language: [
        ...(updatedState.product_intelligence.target_customer_language ?? []),
        correctionEntry,
      ],
      gap_analysis: {
        ...updatedState.product_intelligence.gap_analysis,
        missing_from_brief: [
          ...(updatedState.product_intelligence.gap_analysis?.missing_from_brief ?? []),
          `User-corrected audience note: ${cp1.audience_corrections.trim()}`,
        ],
      },
    };
    logger.debug('[CP1] Injected audience corrections into product_intelligence');
  }

  return updatedState;
}

// ============================================
// SPRINT 4 — STARRED POST STYLE REFERENCE SYSTEM
// ============================================

/**
 * Sprint 4: Analyze starred posts from Checkpoint 4 to extract common voice patterns.
 * Returns a StyleReference object injected into Weeks 2-4 content prompts.
 *
 * @param starredPosts  - Posts the user starred at CP4
 * @param flaggedPosts  - Posts the user flagged as "avoid this"
 * @param feedbackNote  - User's free-text notes from CP4
 * @param state         - SharedState (for brand context)
 */
export async function analyzeStarredPosts(
  starredPosts: any[],
  flaggedPosts: any[],
  feedbackNote: string,
  state: SharedState
): Promise<import('../types').StyleReference> {
  if (!starredPosts || starredPosts.length === 0) {
    return {
      starred_post_count: 0,
      common_voice_patterns: [],
      hook_style: 'No style reference available — insufficient starred posts',
      tone_descriptors: [],
      avoid_patterns: [],
      raw_feedback: feedbackNote ?? '',
    };
  }

  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const model = DEFAULT_GEMINI_MODEL;

  const systemInstruction = `You are a brand voice analyst. Read the starred posts and extract SPECIFIC voice patterns unique to this brand. Do not describe generic good writing. Find what these posts have in common that is ownable only by this brand.

Return ONLY valid JSON:
{
  "starred_post_count": <number>,
  "common_voice_patterns": [
    "Specific, enforceable pattern 1 — describes exactly what the posts do",
    "Pattern 2",
    "Pattern 3",
    "Pattern 4"
  ],
  "hook_style": "The dominant hook format across starred posts — specific enough to replicate",
  "tone_descriptors": ["Word 1", "Word 2", "Word 3"],
  "avoid_patterns": [
    "Pattern from flagged posts to avoid 1",
    "Avoid pattern 2"
  ],
  "raw_feedback": "The user feedback note verbatim"
}`;

  const prompt = `Analyze these starred posts. Extract voice patterns unique to this brand.

BRAND CONTEXT:
Product: ${state.product_intelligence?.product_name ?? state.user_input?.product?.name ?? 'Unknown'}
Industry: ${state.user_input?.business?.industry ?? 'Unknown'}
Brand voice: ${state.product_intelligence?.brand_voice ?? 'Not specified'}

STARRED POSTS (user approved):
${JSON.stringify(starredPosts, null, 2)}

FLAGGED POSTS (user rejected):
${JSON.stringify(flaggedPosts.slice(0, 3), null, 2)}

USER FEEDBACK:
"${feedbackNote ?? 'No additional notes'}"

Return ONLY valid JSON.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.3,
      },
    });

    const result = extractJSON(response.text || '{}');
    return {
      starred_post_count: result.starred_post_count ?? starredPosts.length,
      common_voice_patterns: result.common_voice_patterns ?? [],
      hook_style: result.hook_style ?? '',
      tone_descriptors: result.tone_descriptors ?? [],
      avoid_patterns: result.avoid_patterns ?? [],
      raw_feedback: feedbackNote ?? '',
    };
  } catch (e) {
    logger.warn('[StarredPostAnalysis] Failed:', e);
    return {
      starred_post_count: starredPosts.length,
      common_voice_patterns: ['Analysis failed — use general brand voice guidelines'],
      hook_style: '',
      tone_descriptors: [],
      avoid_patterns: [],
      raw_feedback: feedbackNote ?? '',
    };
  }
}

// ============================================
// SPRINT 4 — STYLE REFERENCE (3-PARAM VERSION)
// ============================================

/**
 * Sprint 4: Analyse starred/flagged posts to extract concrete, repeatable voice patterns.
 * This is the 3-param version (no state) used for simpler callers that don't need brand context.
 * For the full 4-param version with brand context, use analyzeStarredPosts().
 *
 * @param starredPosts       - Posts the user loved (extract patterns to replicate)
 * @param flaggedPosts       - Posts the user disliked (extract patterns to avoid)
 * @param freeTextFeedback   - User's free-text feedback notes
 */
export async function generateStyleReferenceAnalysis(
  starredPosts: any[],
  flaggedPosts: any[],
  freeTextFeedback: string
): Promise<import('../types').StyleReference> {
  if (starredPosts.length === 0) {
    return {
      starred_post_count: 0,
      common_voice_patterns: [],
      hook_style: 'No starred posts — continue with default voice from tone selection',
      tone_descriptors: [],
      avoid_patterns: [],
      raw_feedback: freeTextFeedback,
      current_style_guide: '',
    };
  }

  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const model = DEFAULT_GEMINI_MODEL;

  const systemInstruction = `You are a content strategist analysing a set of social media posts to extract concrete, repeatable voice and structural patterns.

Your output will be injected into future content generation prompts. Be specific — "uses direct address + rhetorical question + specific number" is useful. "engaging and authentic" is useless.

Analyse the STARRED posts for what to replicate. Analyse the FLAGGED posts for what to avoid.

Return ONLY valid JSON matching this schema:
{
  "common_voice_patterns": [
    "string — a specific, repeatable pattern observed in 2+ starred posts",
    "string — another pattern",
    "string — another pattern"
  ],
  "hook_style": "string — one-paragraph description of the dominant hook format across starred posts",
  "tone_descriptors": [
    "string — one-word or short-phrase descriptor of the voice in starred posts",
    "string — another descriptor",
    "string — another descriptor"
  ],
  "avoid_patterns": [
    "string — a specific pattern from FLAGGED posts to avoid",
    "string — another avoid pattern"
  ],
  "current_style_guide": "string — a 3-4 sentence paragraph a content writer could read before generating any post to immediately write in the right voice. Specific, actionable, concrete."
}`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: `Analyse these starred posts and extract concrete voice patterns.

STARRED POSTS (user loved these — extract what makes them work):
${JSON.stringify(starredPosts, null, 2)}

FLAGGED POSTS (user disliked these — extract what to avoid):
${JSON.stringify(flaggedPosts, null, 2)}

USER'S RAW FEEDBACK NOTES:
"${freeTextFeedback || 'None provided'}"

Extract 3-5 specific, repeatable patterns from the starred posts. Be diagnostic, not descriptive.`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.3,
      },
    });

    const result = extractJSON(response.text || '{}');
    return {
      starred_post_count: starredPosts.length,
      common_voice_patterns: result.common_voice_patterns ?? [],
      hook_style: result.hook_style ?? 'Pattern extraction failed',
      tone_descriptors: result.tone_descriptors ?? [],
      avoid_patterns: result.avoid_patterns ?? [],
      raw_feedback: freeTextFeedback,
      current_style_guide: result.current_style_guide ?? '',
    };
  } catch (e) {
    logger.warn('[StyleReference] generateStyleReferenceAnalysis failed:', e);
    return {
      starred_post_count: starredPosts.length,
      common_voice_patterns: [],
      hook_style: 'Analysis failed — continue with default voice',
      tone_descriptors: [],
      avoid_patterns: [],
      raw_feedback: freeTextFeedback,
      current_style_guide: '',
    };
  }
}

/**
 * Sprint 4: Render a StyleReference as a formatted prompt block.
 * Used in Weeks 2-4 content generation to keep new posts consistent with
 * the voice patterns extracted from the user's starred posts at CP4.
 * Returns empty string if no style reference exists or no posts were starred.
 */
export function buildStyleReferenceBlock(styleRef: import('../types').StyleReference | null | undefined): string {
  if (!styleRef || styleRef.starred_post_count === 0) return '';

  return `
════════════════════════════════════════════════════════════════
STYLE REFERENCE — DERIVED FROM USER'S STARRED POSTS (CP4)
════════════════════════════════════════════════════════════════
The user starred ${styleRef.starred_post_count} posts. The patterns below define what
"great" looks like for THIS brand. Replicate these patterns — do not drift from them.

STYLE GUIDE (read this before writing anything):
${styleRef.current_style_guide || 'No style guide generated — use default brand voice'}

COMMON VOICE PATTERNS (replicate these):
${styleRef.common_voice_patterns.length > 0
    ? styleRef.common_voice_patterns.map((p: string, i: number) => `  ${i + 1}. ${p}`).join('\n')
    : '  None extracted yet'}

DOMINANT HOOK STYLE:
  ${styleRef.hook_style}

TONE DESCRIPTORS:
${styleRef.tone_descriptors.length > 0
    ? styleRef.tone_descriptors.map((t: string) => `  • ${t}`).join('\n')
    : '  None extracted yet'}

${styleRef.avoid_patterns.length > 0 ? `PATTERNS TO AVOID (from flagged posts):
${styleRef.avoid_patterns.map((p: string, i: number) => `  🚫 ${i + 1}. ${p}`).join('\n')}` : ''}

${styleRef.raw_feedback ? `USER'S RAW FEEDBACK:
  "${styleRef.raw_feedback}"` : ''}
════════════════════════════════════════════════════════════════
`;
}

// ============================================
// SPRINT 4 — FEEDBACK MEMORY SYSTEM
// ============================================

/**
 * Sprint 4: Render the FeedbackMemory as an enforceable prompt block.
 * Injected into every content generation call after Week 1.
 * Works alongside buildSpecificityPack() — the Specificity Pack is static brand context,
 * FeedbackMemory is the temporal layer: what has been learned from user feedback so far.
 */
export function buildFeedbackMemoryBlock(state: SharedState): string {
  const memory = state.feedback_memory;
  if (!memory || memory.version === 0) return '';

  const styleRef = state.checkpoint_feedback?.style_reference;

  let block = `
════════════════════════════════════════════════════════════════
FEEDBACK MEMORY — LEARNED CONSTRAINTS (v${memory.version}, ${memory.last_updated.split('T')[0]})
════════════════════════════════════════════════════════════════
Everything below is NON-NEGOTIABLE — it overrides any conflicting default behaviour.
`;

  if (memory.mandatory_angles.length > 0) {
    block += `
MANDATORY ANGLES (user consistently starred these — include at least one):
${memory.mandatory_angles.map((a, i) => `  ✅ ${i + 1}. "${a}"`).join('\n')}
`;
  }

  if (memory.banned_angles.length > 0) {
    block += `
BANNED ANGLES (user consistently flagged these — never use):
${memory.banned_angles.map((a, i) => `  🚫 ${i + 1}. "${a}"`).join('\n')}
`;
  }

  if (memory.style_patterns.length > 0 || memory.hook_style) {
    block += `
PROVEN VOICE PATTERNS (from starred posts — replicate these):
${memory.style_patterns.map((p, i) => `  ${i + 1}. ${p}`).join('\n')}
${memory.hook_style ? `\nDOMINANT HOOK STYLE:\n  "${memory.hook_style}"` : ''}
`;
  }

  if (styleRef?.avoid_patterns && styleRef.avoid_patterns.length > 0) {
    block += `
VOICE PATTERNS TO AVOID (from flagged posts):
${styleRef.avoid_patterns.map((p, i) => `  ${i + 1}. ${p}`).join('\n')}
`;
  }

  if (memory.tone_shifts.length > 0) {
    block += `
TONE CORRECTIONS FROM USER FEEDBACK:
${memory.tone_shifts.map((t, i) => `  ${i + 1}. ${t}`).join('\n')}
`;
  }

  const weekNumbers = Object.keys(memory.week_feedback).map(Number).sort((a, b) => b - a);
  if (weekNumbers.length > 0) {
    const latestWeek = weekNumbers[0];
    const latestFeedback = memory.week_feedback[latestWeek];
    if (latestFeedback?.style_patterns?.length > 0) {
      block += `
MOST RECENT WEEK (Week ${latestWeek}) PATTERNS:
${latestFeedback.style_patterns.map((p, i) => `  ${i + 1}. ${p}`).join('\n')}
${latestFeedback.feedback_notes ? `\nUser notes: "${latestFeedback.feedback_notes}"` : ''}
`;
    }
  }

  block += `════════════════════════════════════════════════════════════════\n`;
  return block;
}

/**
 * Sprint 4: Update (or create) the FeedbackMemory with new checkpoint or content-review data.
 * Merges new feedback deduplicating all arrays. Returns a new object — does not mutate.
 *
 * @param currentMemory  - Existing FeedbackMemory (null on first call)
 * @param newFeedback    - Partial new feedback to merge
 */
export function updateFeedbackMemory(
  currentMemory: import('../types').FeedbackMemory | null | undefined,
  newFeedback: {
    mandatory_angles?: string[];
    banned_angles?: string[];
    starred_post_ids?: string[];
    style_patterns?: string[];
    hook_style?: string;
    tone_shift_note?: string;
    week_number?: number;
    week_starred_ids?: string[];
    week_flagged_ids?: string[];
    week_feedback_notes?: string;
    week_style_patterns?: string[];
  }
): import('../types').FeedbackMemory {
  const base: import('../types').FeedbackMemory = currentMemory ?? {
    version: 0,
    last_updated: new Date().toISOString(),
    mandatory_angles: [],
    banned_angles: [],
    starred_post_ids: [],
    style_patterns: [],
    hook_style: '',
    tone_shifts: [],
    week_feedback: {},
  };

  const mergeUnique = (a: string[], b: string[] = []): string[] =>
    Array.from(new Set([...a, ...b]));

  const updated: import('../types').FeedbackMemory = {
    ...base,
    version: base.version + 1,
    last_updated: new Date().toISOString(),
    mandatory_angles: mergeUnique(base.mandatory_angles, newFeedback.mandatory_angles),
    banned_angles: mergeUnique(base.banned_angles, newFeedback.banned_angles),
    starred_post_ids: mergeUnique(base.starred_post_ids, newFeedback.starred_post_ids),
    style_patterns: mergeUnique(base.style_patterns, newFeedback.style_patterns),
    hook_style: newFeedback.hook_style ?? base.hook_style,
    tone_shifts: newFeedback.tone_shift_note
      ? mergeUnique(base.tone_shifts, [newFeedback.tone_shift_note])
      : base.tone_shifts,
    week_feedback: { ...base.week_feedback },
  };

  if (newFeedback.week_number !== undefined) {
    const wk = newFeedback.week_number;
    const existingWeek = base.week_feedback[wk] ?? {
      starred_post_ids: [],
      flagged_post_ids: [],
      feedback_notes: '',
      style_patterns: [],
    };
    updated.week_feedback[wk] = {
      starred_post_ids: mergeUnique(existingWeek.starred_post_ids, newFeedback.week_starred_ids),
      flagged_post_ids: mergeUnique(existingWeek.flagged_post_ids, newFeedback.week_flagged_ids),
      feedback_notes: newFeedback.week_feedback_notes ?? existingWeek.feedback_notes,
      style_patterns: mergeUnique(existingWeek.style_patterns, newFeedback.week_style_patterns),
    };
  }

  return updated;
}
