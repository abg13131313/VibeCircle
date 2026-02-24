/**
 * Visual Marketing Generator Service — 6-Step Pipeline
 *
 * Implements the full agency-grade marketing visual output pipeline:
 *   Step 1 — Domain & Vibe Detection
 *   Step 2 — Creative Brief (agency format)
 *   Step 3 — Platform-Ready Copy
 *   Step 4 — Visual System (domain-adaptive)
 *   Step 5 — Image Generation Prompts (3 variants × 3 AI tools)
 *   Step 6 — Quality Check & Revision
 */

// ─── Input Types ─────────────────────────────────────────────────────────────

export type Platform = 'Instagram' | 'Twitter' | 'Telegram' | 'LinkedIn' | 'Blog';
export type Stage = 'pre-launch' | 'community-building' | 'launch' | 'growth';
export type VisualVibe =
  | 'A_Institutional_Trust'
  | 'B_Premium_Minimal'
  | 'C_Bold_High_Energy'
  | 'D_Warm_Human'
  | 'E_Futuristic_Tech'
  | 'F_Luxury_Craft'
  | 'G_Playful_Creator';

export interface VisualMarketingInput {
  /** A) Product/Project Description */
  product_description: string;
  /** B) Website URL (optional) */
  website_url?: string;
  /** C) Platform */
  platform: Platform;
  /** D) Stage */
  stage: Stage;
  /** E) Brand Assets */
  brand_name?: string;
  logo_url?: string;
  brand_colors?: string;  // hex codes, comma-separated
  brand_fonts?: string;
  /** F) Constraints */
  audience_location?: string;
  tone_keywords: string[];  // 2-3 from: premium, friendly, bold, minimalist, playful, institutional, luxury, edgy, spiritual, clinical
  do_not_include?: string;  // e.g. "coins, faces, medical claims"
}

// ─── Output Types ─────────────────────────────────────────────────────────────

export interface AudiencePersona {
  who_they_are: string;
  what_they_care_about: string;
  what_they_fear: string;
}

export interface Step1DomainVibe {
  industry_domain: string;
  audience_persona: AudiencePersona;
  positioning_angle: string;
  visual_vibe: VisualVibe;
  visual_vibe_label: string;
  anti_style_list: string[];
}

export interface Step2CreativeBrief {
  core_message: string;
  key_benefits: [string, string, string];
  proof_cues: [string, string, string];
  cta_style: string;
  content_objective: string;
  visual_keywords: [string, string, string, string, string];
}

export interface Step3Copy {
  main_post: string;
  alternative_post: string;
  hooks: [string, string, string, string, string];
  hashtags: string[];
  compliance_disclaimer?: string;
}

export interface Step4VisualSystem {
  color_logic: string;
  lighting_texture: string;
  shape_language: string;
  composition_rules_1x1: string;
  typography_placement: string;
  negative_space_rules: string;
}

export interface ImagePromptVariant {
  description: string;
  scene_metaphor: string;
  composition: string;
  color_palette: string;
  material_lighting: string;
  avoid_list: string[];
  logo_placement: string;
  gemini_prompt: string;
  midjourney_prompt: string;
  nano_banana_prompt: string;
}

export interface Step5ImagePrompts {
  hero_concept: ImagePromptVariant;
  simple_template: ImagePromptVariant;
  story_variant: ImagePromptVariant;
}

export interface QualityScores {
  brand_consistency: number;
  non_genericness: number;
  platform_suitability: number;
  agency_feel: number;
}

export interface Step6QualityCheck {
  scores: QualityScores;
  weakest_area: string;
  revision_applied: string;
  final_notes: string;
}

export interface VisualMarketingOutput {
  step1_domain_vibe: Step1DomainVibe;
  step2_creative_brief: Step2CreativeBrief;
  step3_copy: Step3Copy;
  step4_visual_system: Step4VisualSystem;
  step5_image_prompts: Step5ImagePrompts;
  step6_quality_check: Step6QualityCheck;
  generated_at: string;
  platform: Platform;
  stage: Stage;
  brand_name: string;
}

// ─── System Prompt ─────────────────────────────────────────────────────────────

const SYSTEM_INSTRUCTION = `You are an expert Creative Director + Brand Strategist + Performance Copywriter + AI Visual Prompt Engineer working for a top-tier marketing agency.

Your task is to produce agency-grade marketing outputs across 6 structured steps. Every output must be NON-GENERIC and look like it was crafted by a specialist who deeply understands the domain, audience, and platform.

CRITICAL RULES:
- NEVER use generic platitudes ("transform your business", "unlock your potential", "game-changer")
- EVERY claim must be specific, grounded, and tied to the actual domain
- Copy must stop the scroll — no corporate-speak, no boilerplate
- Visual prompts must be precise enough for an AI image generator to produce on-brand results
- Quality check must be honest — flag real weaknesses, not fake praise

You will receive brand inputs and must output a complete JSON object with all 6 steps.

OUTPUT FORMAT — return ONLY valid JSON, no markdown, no extra text:
{
  "step1_domain_vibe": {
    "industry_domain": "Specific industry/domain name (e.g., B2B SaaS / Fleet Management / DeFi / Mental Health)",
    "audience_persona": {
      "who_they_are": "2-3 sentence vivid description — job title, age, context, mindset",
      "what_they_care_about": "Top 3 things driving their daily decisions",
      "what_they_fear": "The specific outcome they're trying to avoid — be precise"
    },
    "positioning_angle": "One crisp sentence — 'the only X that Y for Z without W'",
    "visual_vibe": "ONE of: A_Institutional_Trust | B_Premium_Minimal | C_Bold_High_Energy | D_Warm_Human | E_Futuristic_Tech | F_Luxury_Craft | G_Playful_Creator",
    "visual_vibe_label": "Human-readable label for the chosen vibe",
    "anti_style_list": ["8 specific things to NEVER do visually in THIS domain — domain-specific, not generic design advice"]
  },
  "step2_creative_brief": {
    "core_message": "The single idea this content must communicate — one sentence, plain English",
    "key_benefits": ["Benefit 1 — specific outcome, not feature", "Benefit 2", "Benefit 3"],
    "proof_cues": ["Proof cue 1 — what would build immediate credibility here", "Proof cue 2", "Proof cue 3"],
    "cta_style": "Exact CTA instruction — 'Save this + follow for weekly X', 'Join the waitlist → link in bio', etc.",
    "content_objective": "What this piece of content must accomplish at this stage (community-building vs conversion vs trust-building)",
    "visual_keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"]
  },
  "step3_copy": {
    "main_post": "Complete platform-ready post — 150-300 words with hook, body, CTA. Scroll-stopping. No cringe hype.",
    "alternative_post": "Alternative angle — different emotional register or use case — same length rules",
    "hooks": [
      "Hook 1 — opens with a provocation or contrarian take",
      "Hook 2 — opens with a specific number or fact",
      "Hook 3 — opens with a fear or frustration the audience has",
      "Hook 4 — opens with a story moment",
      "Hook 5 — opens with a direct question to the reader"
    ],
    "hashtags": ["10 hashtags — industry-appropriate, not spammy — mix of niche and broad"],
    "compliance_disclaimer": "Only include if domain is regulated (finance/health/legal) — soft compliance-safe line. Omit if not applicable."
  },
  "step4_visual_system": {
    "color_logic": "Specific color palette rationale for this domain + vibe — include proposed hex codes if not provided, explain why they're right for this space",
    "lighting_texture": "Precise lighting style — e.g. 'matte dark background with single soft Rembrandt key light, subtle paper grain texture at 15% opacity'",
    "shape_language": "Domain-specific shape system — e.g. 'architectural straight lines, no curves — signals precision and trust in fintech'",
    "composition_rules_1x1": "Exact rules for 1:1 format — subject placement, safe zones, focal point",
    "typography_placement": "Where headline, subtext, and CTA sit — with % width and margin rules",
    "negative_space_rules": "Where to deliberately leave empty space and why it serves this brand"
  },
  "step5_image_prompts": {
    "hero_concept": {
      "description": "What this image concept is and why it's the most premium option",
      "scene_metaphor": "The visual metaphor tied to the domain — specific and evocative",
      "composition": "Camera angle, depth of field, subject placement",
      "color_palette": "Exact colors with hex codes",
      "material_lighting": "Materials and lighting technique",
      "avoid_list": ["10 specific negatives for this image — domain-specific"],
      "logo_placement": "Exact logo placement instruction",
      "gemini_prompt": "200+ word Gemini-optimized image generation prompt — cinematic, precise, with metaphor",
      "midjourney_prompt": "Midjourney-style prompt — compact, parameter-rich, uses :: weighting syntax",
      "nano_banana_prompt": "60-80 word strict identity-safe prompt — no wild claims, clean brand-safe output"
    },
    "simple_template": {
      "description": "What makes this repeatable and fast to produce",
      "scene_metaphor": "Simpler, modular metaphor for daily use",
      "composition": "Camera angle, depth of field, subject placement",
      "color_palette": "Exact colors with hex codes",
      "material_lighting": "Materials and lighting technique",
      "avoid_list": ["10 specific negatives"],
      "logo_placement": "Exact logo placement instruction",
      "gemini_prompt": "150+ word Gemini prompt for simple template",
      "midjourney_prompt": "Midjourney-style prompt for simple template",
      "nano_banana_prompt": "50-70 word strict prompt for simple template"
    },
    "story_variant": {
      "description": "Why this works for carousel or story format specifically",
      "scene_metaphor": "Story-format metaphor — sequential, emotional",
      "composition": "Vertical composition rules for story/carousel",
      "color_palette": "Exact colors with hex codes",
      "material_lighting": "Materials and lighting technique",
      "avoid_list": ["10 specific negatives for story format"],
      "logo_placement": "Exact logo placement instruction",
      "gemini_prompt": "150+ word Gemini prompt for story/carousel",
      "midjourney_prompt": "Midjourney-style prompt for story",
      "nano_banana_prompt": "50-70 word strict prompt for story"
    }
  },
  "step6_quality_check": {
    "scores": {
      "brand_consistency": 8,
      "non_genericness": 9,
      "platform_suitability": 8,
      "agency_feel": 9
    },
    "weakest_area": "Name the lowest-scoring dimension and exactly why it scored lower",
    "revision_applied": "Describe what specific change was made to push the weakest score up — be concrete",
    "final_notes": "2-3 sentences on what makes this output strong and what to watch for in execution"
  }
}`;

// ─── Service Function ──────────────────────────────────────────────────────────

function buildUserPrompt(input: VisualMarketingInput): string {
  const logoInstruction = input.logo_url
    ? `Logo file/URL: ${input.logo_url} — place as overlay, bottom-right, 6–8% width, 70–85% opacity, clear margin`
    : input.brand_name
    ? `No logo file — use text logo: "${input.brand_name}" in a small footer lockup`
    : 'No logo provided — leave space for text logo in footer';

  return `Generate a complete 6-step visual marketing plan for the following brand:

A) PRODUCT / PROJECT DESCRIPTION:
${input.product_description}

B) WEBSITE: ${input.website_url || 'N/A'}

C) PLATFORM: ${input.platform}

D) STAGE: ${input.stage}

E) BRAND ASSETS:
- Brand name: ${input.brand_name || 'Not provided'}
- Logo: ${logoInstruction}
- Colors: ${input.brand_colors || 'Not provided — propose a palette'}
- Fonts: ${input.brand_fonts || 'Not provided — propose appropriate fonts'}

F) CONSTRAINTS:
- Audience location: ${input.audience_location || 'Global'}
- Tone: ${input.tone_keywords.join(', ')}
- Do NOT include: ${input.do_not_include || 'None specified'}

Infer all missing details from the product description. Do not ask questions — make expert creative decisions. Return ONLY the JSON object.`;
}

export async function generateVisualMarketingPlan(
  input: VisualMarketingInput
): Promise<VisualMarketingOutput> {
  const response = await fetch('/api/generate-content', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: buildUserPrompt(input),
      systemInstruction: SYSTEM_INSTRUCTION,
      model: 'gemini-2.5-pro-preview-05-06',
      responseMimeType: 'application/json',
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
    throw new Error(err.error || `Generation failed (${response.status})`);
  }

  const data = await response.json();
  const raw = JSON.parse(data.text || '{}');

  return {
    ...raw,
    generated_at: new Date().toISOString(),
    platform: input.platform,
    stage: input.stage,
    brand_name: input.brand_name || 'Brand',
  } as VisualMarketingOutput;
}
