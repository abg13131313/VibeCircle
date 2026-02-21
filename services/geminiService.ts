
import { GoogleGenAI, Type } from "@google/genai";
import { AgentID, SharedState } from "../types";
import { extractJSON, validateAgentResponse } from "../shared/jsonUtils";
import { DEFAULT_GEMINI_MODEL, SEARCH_GROUNDED_AGENTS, logger } from "../shared/constants";

/**
 * Retrieve the Gemini API key.
 * In production this MUST be routed through the backend API (see secureGeminiService.ts).
 * The VITE_ prefixed key is accepted ONLY during local development.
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
      'WARNING: Gemini API key is being used directly in the frontend in production. ' +
      'This is a security risk. Migrate all AI calls to the backend API (/api/generate-agent).'
    );
  }
  return key;
}

/**
 * Helper to sleep for exponential backoff
 */
export const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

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
  strategyContext: any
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
 * Executes a function with retry logic specifically for transient 503/UNAVAILABLE or 429/QUOTA errors
 */
async function withRetry<T>(fn: () => Promise<T>, maxRetries = 5): Promise<T> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      // Enhanced error logging
      console.error('[TERMINAL] ❌ ============================================');
      console.error('[TERMINAL] ❌ ERROR in withRetry (Attempt', i + 1, 'of', maxRetries + ')');
      console.error('[TERMINAL] ❌ Error message:', error?.message || 'Unknown error');
      console.error('[TERMINAL] ❌ Error code:', error?.code || error?.status || 'N/A');
      console.error('[TERMINAL] ❌ Full error details:', JSON.stringify({
        message: error?.message,
        code: error?.code,
        status: error?.status,
        statusText: error?.statusText,
        name: error?.name,
        stack: error?.stack?.substring(0, 300)
      }, null, 2));
      console.error('[TERMINAL] ❌ ============================================');
      
      const errorMessage = (error?.message || "").toLowerCase();
      
      // Match 503, 429, common quota/rate limit strings, and JSON parse failures (NOT 404 - model not found is permanent)
      const isTransient =
        errorMessage.includes("503") ||
        errorMessage.includes("429") ||
        errorMessage.includes("unavailable") ||
        errorMessage.includes("quota") ||
        errorMessage.includes("rate limit") ||
        errorMessage.includes("resource has been exhausted") ||
        errorMessage.includes("exhausted") ||
        errorMessage.includes("no valid json found") ||
        errorMessage.includes("invalid json response");

      // 404 "not found" is a permanent error (e.g. deprecated model) - do not retry
      const isPermanent =
        errorMessage.includes("404") ||
        errorMessage.includes("not found");

      if (isPermanent) {
        console.error('[TERMINAL] ❌ Permanent error (404/not found) - not retrying');
        throw error;
      }

      if (isTransient && i < maxRetries - 1) {
        // Exponential backoff: 5s, 15s, 30s, 60s... + jitter to handle 429 rate limits
        const backoffTime = Math.min(Math.pow(3, i + 1) * 2000 + Math.random() * 3000, 90000);
        console.warn(`[TERMINAL] ⏳ Retrying in ${Math.round(backoffTime)}ms due to: ${error?.message}`);
        await sleep(backoffTime);
        continue;
      }
      
      console.error('[TERMINAL] ❌ Max retries reached or non-transient error. Throwing...');
      throw error;
    }
  }
  throw lastError;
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
    [AgentID.POSITIONING]: `You are the Positioning Strategist. Create positioning. Return JSON.`,
    [AgentID.MESSAGING]: `You are the Messaging Architect. Map messages. Return JSON.`,
    [AgentID.NARRATIVE]: `You are the Narrative Designer. Story frameworks. Return JSON.`,
    [AgentID.CAMPAIGN]: `You are the Campaign Planner. 90-day roadmap. Return JSON.`,
    [AgentID.CONTENT]: `You are the Content Strategy Agent. Pillars/topics. Return JSON.`,
    [AgentID.COMMUNITY]: `You are the Community Outreach Agent. Entry strategies. Return JSON.`,
    [AgentID.PERFORMANCE]: `You are the Performance Framework Agent. Define KPIs. Return JSON.`,
    [AgentID.BRAND_TONE_CURATOR]: `You are the Brand Tone Curator. Recommend 5 tones. 
Return JSON in this format: { "brand_tone_options": [ { "tone_id": "id", "name": "Name", "description": "...", "example_post": { "content": "..." }, "voice_characteristics": ["...", "..."], "best_for": ["...", "..."], "recommended": boolean } ] }`,
    [AgentID.DAILY_CONTENT_SCHEDULER]: `You are the DAILY CONTENT SCHEDULER. Write actual posts for Week 1 (Mon-Sun).
Return JSON with 'week_1_content_calendar' (Mon-Sun keys) and 'content_summary'.
MUST match selected_brand_tone voice perfectly.`,
    [AgentID.VISUAL_CONCEPTOR]: `You are the VISUAL CONTENT CONCEPTOR. Design Instagram specs.
Return JSON with 'instagram_visuals' and 'creation_time_summary'.`,
    [AgentID.PACKAGE_ASSEMBLER]: `You are the EXECUTION PACKAGE ASSEMBLER. 
Return JSON with 'execution_package' containing 'master_spreadsheet' (CSV), 'daily_checklists' (MD), 'instagram_design_pack', and 'quick_start_guide' (MD).`,
    [AgentID.UI_RENDERER]: `You are the UI Display Renderer Agent.
Convert JSON inputs into beautiful, user-friendly HTML.
NEVER show raw JSON. ALWAYS return clean HTML within a JSON field named 'html'.
Ensure clickable elements call:
- Brand Tone: 'window.onSelectTone(tone_id)'
- Checkpoint: 'window.onCheckpointContinue()', 'window.onCheckpointAdjust()', 'window.onCheckpointRestart()'
- Content Preview/Package: 'window.onApproveDownload()', 'window.onChangeTone()'
Detect if input is 'brand_tone_options', 'week_1_content_calendar', 'execution_package', or 'phase_summary'.`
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
    [AgentID.POSITIONING]: `Positioning from: ${JSON.stringify(state.phase_1_outputs)}.`,
    [AgentID.MESSAGING]: `Messaging from: ${JSON.stringify(state.phase_2_outputs)}.`,
    [AgentID.NARRATIVE]: `Narrative for: ${JSON.stringify(state.phase_2_outputs)}.`,
    [AgentID.CAMPAIGN]: `90-day roadmap for: ${JSON.stringify(state.phase_2_outputs)}.`,
    [AgentID.CONTENT]: `Content pillars for: ${JSON.stringify(state.phase_2_outputs)}.`,
    [AgentID.COMMUNITY]: `Outreach for: ${JSON.stringify(state.phase_1_outputs)}.`,
    [AgentID.PERFORMANCE]: `Framework for: ${JSON.stringify(state.phase_3_outputs)}.`,
    [AgentID.BRAND_TONE_CURATOR]: `Suggest 5 tones for: ${JSON.stringify(state.phase_2_outputs)}.`,
    [AgentID.DAILY_CONTENT_SCHEDULER]: `Generate Week 1 Posts. 
Tone: ${JSON.stringify(state.selected_tone)}
Strategy: ${JSON.stringify(state.final_plan)}`,
    [AgentID.VISUAL_CONCEPTOR]: `Visual Specs for: ${JSON.stringify(state.execution_layer?.daily_content)}.`,
    [AgentID.PACKAGE_ASSEMBLER]: `Assemble package: ${JSON.stringify({ 
      strategy: state.final_plan, 
      tone: state.selected_tone, 
      content: state.execution_layer?.daily_content, 
      visuals: state.execution_layer?.visual_concepts 
    })}`,
    [AgentID.UI_RENDERER]: `Render this JSON: ${extraContext}`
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
    const { systemInstruction, prompt } = getSingleDayContentPrompt(
      dayNumber,
      previousDays,
      state.selected_tone,
      state.final_plan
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
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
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
  
  const systemInstruction = `You are an expert Instagram content strategist AND visual designer creating scroll-stopping content.

STRATEGIC CONTEXT FROM RESEARCH & STRATEGY:
${JSON.stringify({
  positioning: strategy?.positioning,
  messaging: strategy?.messaging,
  target_audience: strategy?.audience,
  pain_points: strategy?.pain_points,
  unique_value: strategy?.unique_value
}, null, 2)}

${voiceBlock}

BRAND TONE REFERENCE (for context):
${JSON.stringify(selectedTone, null, 2)}

INDUSTRY CONTEXT:
${JSON.stringify(industryContext, null, 2)}

CONTENT BRIEF:
${JSON.stringify(suggestion, null, 2)}

DAY: ${dayNumber || 'Next post'}

${noveltyConstraint}

INSTAGRAM BEST PRACTICES YOU MUST FOLLOW:
- First line is CRITICAL - it's the hook that stops the scroll
- 2200 character limit (use it wisely)
- Use line breaks for readability (don't write walls of text)
- Emojis are encouraged but don't overdo it
- Hashtags: 5-10 relevant ones, mix of popular and niche
- CTA should be natural, not salesy
- Tell stories, don't just sell
- Value first, promotion second

VISUAL DESIGN REQUIREMENTS:
You MUST create a stunning, industry-aligned visual concept that:
1. REFLECTS THE BRAND'S INDUSTRY using appropriate visual language and design elements
2. USES MODERN DESIGN TRENDS (glassmorphism, 3D typography, bold gradients, claymorphism)
3. CREATES VISUAL HIERARCHY with clear focal points and strategic white space
4. MATCHES THE MESSAGE - visuals reinforce the post content
5. STANDS OUT in the Instagram feed while maintaining professional quality

INDUSTRY-SPECIFIC VISUAL GUIDELINES:

Tech/SaaS:
- Clean, modern, minimal aesthetic
- Gradients, glassmorphism, subtle 3D effects
- Code snippets, UI elements, dashboard mockups
- Cool color palettes (blues, purples, teals)
- Sans-serif fonts (Inter, Montserrat, SF Pro)

Food & Beverage:
- Rich, appetizing imagery
- Warm color palettes (reds, oranges, yellows)
- Overhead shots, ingredient close-ups
- Playful or elegant typography based on brand
- Texture (wood, marble, fabric)

Fashion/Lifestyle:
- Aspirational imagery
- High contrast or muted pastels
- Lifestyle photography, model shots
- Trendy fonts, custom lettering
- Magazine editorial style

B2B/Professional Services:
- Sophisticated, trustworthy
- Professional photography or abstract concepts
- Muted corporate colors with bold accents
- Clean typography, generous white space
- Charts, data viz, conceptual imagery

Health & Wellness:
- Calming, natural
- Earth tones, soft pastels
- Nature imagery, people in action
- Friendly, approachable fonts
- Organic shapes, flowing lines

2025/2026 DESIGN TRENDS TO USE:
- 3D Typography: Extruded, shadowed, floating text
- Glassmorphism: Frosted glass effects, transparency, blur
- Bold Gradients: Vibrant, multi-color gradients
- Claymorphism: Soft, inflated, clay-like elements
- Duotone: Two-color image treatments
- Kinetic Typography: Dynamic, energetic text layouts
- Maximal Minimalism: Bold but simple
- Neo-brutalism: Raw, bold, grid-based

Return JSON:
{
  "platform": "Instagram",
  "content_type": "Feed Post",
  "caption": "Full caption with line breaks",
  "hook": "First line only",
  "hashtags": ["tag1", "tag2"],
  "emoji_suggestions": "Suggested emojis for the post",
  "best_time_to_post": "Recommended posting time",
  "engagement_tip": "How to boost engagement with this post",
  "character_count": 0,
  "visual_concept": {
    "layout_style": "hero_image_with_text_overlay | split_screen | full_bleed_typography | card_stack | 3D_mockup | illustrated_scene",
    "color_palette": {
      "primary": "#HEX",
      "secondary": "#HEX",
      "accent": "#HEX",
      "background": "#HEX",
      "text": "#HEX",
      "rationale": "Why these colors fit the industry/brand"
    },
    "typography": {
      "headline_font": "Font family name",
      "headline_style": "Bold, size 48px, letter-spacing -2%",
      "body_font": "Font family name",
      "body_style": "Regular, size 16px, line-height 1.5",
      "hierarchy": "How text elements are prioritized"
    },
    "visual_elements": [
      {
        "type": "gradient",
        "description": "Detailed description of this visual element",
        "placement": "Where it goes on the canvas",
        "purpose": "Why this element supports the message"
      }
    ],
    "imagery": {
      "style": "photography | illustration | 3D_render | abstract | minimalist | maximalist",
      "subject": "What the main image should depict",
      "mood": "Energetic, calm, aspirational, authentic, bold",
      "treatment": "Film grain, high contrast, soft gradients, etc.",
      "context_alignment": "How this relates to the brand's industry"
    },
    "composition": {
      "focal_point": "Where the eye should go first",
      "white_space": "How breathing room is used",
      "balance": "symmetric | asymmetric | radial",
      "grid": "Rule of thirds, golden ratio, custom"
    },
    "trend_application": {
      "current_trends": ["glassmorphism", "3D_typography", "bold_gradients"],
      "how_applied": "Specific trend techniques used in this design"
    },
    "industry_alignment": {
      "visual_cues": "Industry-specific design elements",
      "competitor_differentiation": "How this stands out from competitors"
    },
    "image_generation_prompt": "Detailed prompt for AI image generation (DALL-E/Midjourney/Stable Diffusion style)",
    "implementation_guide": {
      "dimensions": "1080x1080px (Instagram post)",
      "file_format": "PNG with transparency where needed",
      "layers": "Background → Image → Shapes → Text → Overlay",
      "effects": "Shadows, gradients, blurs, glows"
    }
  }
}

IMPORTANT: The visual_concept MUST be detailed, industry-specific, and use modern design trends. Make it scroll-stopping!
Make it READY TO COPY-PASTE. No placeholders, no [INSERT HERE], actual complete content.`;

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
      console.log('📡 [TERMINAL] Calling Gemini API - Model:', model);
      const apiResponse = await ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          responseMimeType: "application/json",
          systemInstruction
        }
      });
      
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
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const model = DEFAULT_GEMINI_MODEL;
  
  // Use global voice block builder (consistent across all channels)
  const voiceBlock = buildVoiceBlock(selectedTone);
  
  console.log('[TERMINAL] 🧾 Voice block preview (LinkedIn):', voiceBlock.substring(0, 200) + '...');
  
  const systemInstruction = `You are a LinkedIn content strategist creating professional thought leadership content.

STRATEGIC CONTEXT:
${JSON.stringify({
  positioning: strategy?.positioning,
  messaging: strategy?.messaging,
  industry_insights: strategy?.market_analysis,
  competitive_advantage: strategy?.differentiation
}, null, 2)}

${voiceBlock}

BRAND TONE REFERENCE (for context):
${JSON.stringify(selectedTone, null, 2)}

CONTENT BRIEF:
${JSON.stringify(suggestion, null, 2)}

LINKEDIN BEST PRACTICES:
- Professional but human - not corporate-speak
- 3000 character limit
- First 2 lines show in feed - make them count
- Use short paragraphs (2-3 lines max)
- One idea per post
- Data and insights > opinions
- Personal stories work well
- Hashtags: 3-5 max, highly relevant
- End with a question or discussion prompt
- NO emoji spam (1-2 max, and only if natural)

CONTENT STRUCTURE:
1. Hook (first 2 lines visible in feed)
2. Context/Story (why this matters)
3. Insight/Learning (the meat)
4. Application (how to use this)
5. Discussion prompt (engage the audience)
6. Hashtags (3-5 professional ones)

Return JSON:
{
  "platform": "LinkedIn",
  "content_type": "Thought Leadership Post",
  "post_text": "Full post with line breaks",
  "hook": "First 2 lines",
  "hashtags": ["ProfessionalTag1", "IndustryTag2"],
  "comment_starters": ["Question to spark discussion"],
  "best_time_to_post": "Tuesday-Thursday, 8-10 AM",
  "engagement_strategy": "How to maximize engagement",
  "character_count": 0
}

Make it insightful, authentic, and discussion-worthy. Ready to post.`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model,
      contents: 'Create a LinkedIn post that positions the founder as a thought leader, provides genuine insight, and sparks professional discussion.',
      config: {
        responseMimeType: "application/json",
        systemInstruction
      }
    });
    return JSON.parse(response.text || '{}');
  });
};

// TWITTER CONTENT GENERATOR
export const generateTwitterContent = async (strategy: any, selectedTone: any, suggestion: any, contentType: 'tweet' | 'thread' | 'daily_tweets' = 'daily_tweets') => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const model = DEFAULT_GEMINI_MODEL;

  // Use global voice block builder (consistent across all channels)
  const voiceBlock = buildVoiceBlock(selectedTone);

  console.log('[TERMINAL] 🧾 Voice block preview (Twitter):', voiceBlock.substring(0, 200) + '...');

  const systemInstruction = `You are a Twitter/X content strategist creating ${contentType === 'thread' ? 'engaging threads' : 'viral tweets with clever wordplay'}.

STRATEGIC CONTEXT:
${JSON.stringify({
  positioning: strategy?.positioning,
  key_messages: strategy?.messaging,
  hot_takes: strategy?.differentiation
}, null, 2)}

${voiceBlock}

BRAND TONE REFERENCE (for context):
${JSON.stringify(selectedTone, null, 2)}

CONTENT BRIEF:
${JSON.stringify(suggestion, null, 2)}

TWITTER BEST PRACTICES:
- 280 characters per tweet (strict limit)
- First tweet in thread is EVERYTHING - must hook
- Threads: 5-10 tweets ideal length
- Use line breaks sparingly (space is limited)
- Numbered threads work (1/10, 2/10...)
- End with clear CTA
- Hashtags: 1-2 max (Twitter deprioritizes hashtag spam)
- @ mentions for engagement
- Conversational, punchy tone

${contentType === 'thread' ? `
THREAD STRUCTURE:
1. Hook tweet (make them want to read more)
2. Setup (context)
3. Main points (3-7 tweets, one idea each)
4. Conclusion
5. CTA tweet

Return JSON:
{
  "platform": "Twitter",
  "content_type": "Thread",
  "tweets": [
    "1/ Hook tweet that makes people click 'Show this thread'",
    "2/ Context tweet",
    "3/ Main point 1"
  ],
  "thread_title": "One-line summary",
  "hashtags": ["max2"],
  "engagement_hook": "Question or statement to boost replies",
  "retweet_prompt": "Why people should RT this"
}
` : `
DAILY TWEETS WITH WORDPLAY:
Create exactly 3 different standalone tweets on the SAME topic/theme from the content brief above.
Each tweet MUST use a DIFFERENT wordplay technique. Wordplay techniques include:
- Pun (play on words with double meanings)
- Metaphor/Analogy (comparing the topic to something unexpected)
- Alliteration (repeating initial sounds for rhythm)
- Rhyme/Rhythm (catchy rhythmic phrasing)
- Double entendre (phrase with two interpretations)
- Irony/Wit (saying the opposite or unexpected twist)
- Wordplay twist (surprising reframe at the end)

Each tweet must:
- Be a COMPLETE standalone tweet (not part of a thread)
- Use a DIFFERENT and CLEARLY IDENTIFIABLE wordplay technique
- Stay under 280 characters (STRICT)
- Share the same core message but deliver it with a unique creative spin
- Be ready to post independently at different times of the day

Return JSON:
{
  "platform": "Twitter",
  "content_type": "Daily Tweets",
  "theme": "Brief description of the shared theme/topic",
  "daily_tweets": [
    {
      "tweet_text": "First tweet with wordplay variation",
      "character_count": 0,
      "wordplay_type": "Name of wordplay technique used (e.g. Pun, Metaphor, Alliteration)"
    },
    {
      "tweet_text": "Second tweet with different wordplay variation",
      "character_count": 0,
      "wordplay_type": "Name of wordplay technique used"
    },
    {
      "tweet_text": "Third tweet with yet another wordplay variation",
      "character_count": 0,
      "wordplay_type": "Name of wordplay technique used"
    }
  ],
  "hashtags": ["optional_max_2"],
  "engagement_hook": "Question or statement to boost replies"
}
`}

Make it sharp, quotable, and Twitter-native. Ready to post.`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model,
      contents: contentType === 'thread'
        ? `Create a thread that delivers value fast, aligns with our message, and drives engagement.`
        : `Create 3 daily tweets with clever wordplay variations on the same theme. Each tweet should use a different wordplay technique while delivering the same core message. Make them sharp, witty, and independently postable.`,
      config: {
        responseMimeType: "application/json",
        systemInstruction
      }
    });
    return JSON.parse(response.text || '{}');
  });
};

// YOUTUBE CONTENT GENERATOR
export const generateYouTubeContent = async (strategy: any, selectedTone: any, suggestion: any, videoType: 'long' | 'short' = 'long') => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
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

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model,
      contents: `Create a YouTube ${videoType === 'long' ? 'video' : 'Short'} script that hooks viewers, delivers value, and drives watch time.`,
      config: {
        responseMimeType: "application/json",
        systemInstruction
      }
    });
    return JSON.parse(response.text || '{}');
  });
};

// BLOG POST GENERATOR
export const generateBlogContent = async (strategy: any, selectedTone: any, suggestion: any) => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const model = DEFAULT_GEMINI_MODEL;
  
  // Use global voice block builder (consistent across all channels)
  const voiceBlock = buildVoiceBlock(selectedTone);
  
  console.log('[TERMINAL] 🧾 Voice block preview (Blog):', voiceBlock.substring(0, 200) + '...');
  
  const systemInstruction = `You are an SEO content writer creating comprehensive blog posts.

STRATEGIC CONTEXT:
${JSON.stringify({
  positioning: strategy?.positioning,
  expertise_areas: strategy?.expertise,
  target_keywords: strategy?.seo_opportunities,
  audience_questions: strategy?.pain_points
}, null, 2)}

${voiceBlock}

BRAND TONE REFERENCE (for context):
${JSON.stringify(selectedTone, null, 2)}

CONTENT BRIEF:
${JSON.stringify(suggestion, null, 2)}

BLOG POST BEST PRACTICES:
- Target keyword in title, first paragraph, H2s
- 1500-2500 words for SEO
- Clear H2 and H3 structure
- Short paragraphs (2-4 sentences)
- Lists and bullets for scannability
- Internal links to related content
- External links to authoritative sources
- Meta description under 160 chars
- Conclusion with clear CTA

ARTICLE STRUCTURE:
1. Title (SEO + compelling)
2. Meta description
3. Introduction (hook + promise)
4. Main sections (H2s with substance)
5. Conclusion (summary + CTA)
6. Internal linking opportunities

Return JSON:
{
  "platform": "Blog",
  "content_type": "SEO Article",
  "title": "SEO-optimized title with target keyword",
  "meta_description": "Under 160 chars with keyword",
  "target_keyword": "Primary keyword",
  "secondary_keywords": ["related", "keywords"],
  "introduction": "Opening paragraphs",
  "sections": [
    {
      "heading": "H2 heading",
      "content": "Section content with paragraphs",
      "subsections": [
        {
          "heading": "H3 if needed",
          "content": "Subsection content"
        }
      ]
    }
  ],
  "conclusion": "Summary and CTA",
  "internal_link_opportunities": ["Topic 1", "Topic 2"],
  "external_sources_to_cite": ["Authority site 1"],
  "estimated_word_count": 2000,
  "estimated_read_time": "8 minutes"
}

Make it comprehensive, SEO-optimized, and genuinely helpful.`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model,
      contents: 'Create a complete blog post that ranks well, provides deep value, and positions us as experts.',
      config: {
        responseMimeType: "application/json",
        systemInstruction
      }
    });
    return JSON.parse(response.text || '{}');
  });
};

// EMAIL CONTENT GENERATOR
export const generateEmailContent = async (strategy: any, selectedTone: any, suggestion: any, emailType: 'newsletter' | 'campaign' = 'newsletter') => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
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

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model,
      contents: `Create ${emailType === 'newsletter' ? 'a newsletter' : 'a campaign email'} that engages subscribers and drives clicks.`,
      config: {
        responseMimeType: "application/json",
        systemInstruction
      }
    });
    return JSON.parse(response.text || '{}');
  });
};
