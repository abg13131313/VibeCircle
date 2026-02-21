/**
 * Instagram Image Generation using Gemini gemini-2.5-flash-image (native image generation)
 *
 * FLOW:
 * 1. Get Instagram post caption
 * 2. Use Gemini gemini-2.5-flash-image to generate image directly
 * 3. Return base64 image data URL
 */

import { GoogleGenAI } from "@google/genai";
import type { CinematicBrief } from "../types";

// Helper to log to both console and terminal
function log(message: string, ...args: any[]) {
  console.log(message, ...args);
}

/**
 * Derive a short, catchy on-image headline from post content
 * Prioritizes hook, falls back to first sentence of caption
 */
function deriveImageHeadline(content: any): { headline: string; subline?: string } {
  // Helper to clean text: remove emojis, hashtags, URLs, extra spaces
  const cleanText = (text: string): string => {
    return text
      .replace(/[\u{1F300}-\u{1F9FF}]/gu, '') // Remove emojis
      .replace(/#\w+/g, '') // Remove hashtags
      .replace(/https?:\/\/\S+/gi, '') // Remove URLs
      .replace(/\n+/g, ' ') // Replace newlines with space
      .replace(/\s+/g, ' ') // Collapse multiple spaces
      .trim();
  };

  // Helper to title case
  const toTitleCase = (text: string): string => {
    return text.replace(/\b\w/g, char => char.toUpperCase());
  };

  // Try to extract headline from hook first
  let rawHeadline = '';
  if (content?.hook) {
    rawHeadline = cleanText(content.hook);
  } else if (content?.caption) {
    // Fallback: use first sentence of caption
    const firstSentence = content.caption.split(/[.!?]/)[0];
    rawHeadline = cleanText(firstSentence);
  }

  if (!rawHeadline) {
    return { headline: 'Discover More' }; // Safe fallback
  }

  // Limit headline to 4-6 words (max 50 chars)
  const words = rawHeadline.split(' ').filter(w => w.length > 0);
  let headline = words.slice(0, 6).join(' ');
  if (headline.length > 50) {
    headline = headline.substring(0, 47) + '...';
  }
  headline = toTitleCase(headline);

  // Optional subline: next 6-10 words if available (max 80 chars)
  let subline: string | undefined;
  if (words.length > 6) {
    const sublineWords = words.slice(6, 16);
    subline = sublineWords.join(' ');
    if (subline.length > 80) {
      subline = subline.substring(0, 77) + '...';
    }
  }

  return { headline, subline };
}

/**
 * PROMPT AUGMENTATION LAYER
 * Appends structured rendering instructions to base prompt WITHOUT modifying base text.
 * This mimics Gemini UI's prompt augmentation for consistency and quality.
 * 
 * CRITICAL: Base prompt remains verbatim - augmentation is appended only at generation-time.
 */
function buildAugmentedImagePrompt(
  basePrompt: string,
  opts?: {
    brandName?: string;
    colors?: { primary?: string; secondary?: string; accent?: string; background?: string };
    style?: string;
    mood?: string;
    composition?: string;
    headline?: string;
    subline?: string;
  }
): string {
  // Build color hint if provided
  let colorHint = '';
  if (opts?.colors) {
    const c = opts.colors;
    const colorParts: string[] = [];
    if (c.primary) colorParts.push(`primary ${c.primary}`);
    if (c.secondary) colorParts.push(`secondary ${c.secondary}`);
    if (c.accent) colorParts.push(`accent ${c.accent}`);
    if (c.background) colorParts.push(`background ${c.background}`);
    if (colorParts.length > 0) {
      colorHint = `- Color usage: use brand colors (${colorParts.join(', ')}) as reflections/glows/accents, NOT as flat solid fill on main object.`;
    }
  }

  // Build typography spec if headline provided
  let typographySpec = '';
  if (opts?.headline) {
    typographySpec = `
- TYPOGRAPHY OVERLAY (tasteful on-image text):
  * HEADLINE: "${opts.headline}"
  ${opts.subline ? `* SUBLINE: "${opts.subline}"` : ''}
  * Placement: top-center or center, aligned to grid
  * Font style: modern sans-serif (Inter/SF Pro style), clean kerning, bold headline, regular subline
  * Size: headline large and prominent, subline smaller supporting text
  * Readability: high contrast text color, add subtle gradient panel or soft text shadow behind text for legibility
  * Safe margins: adequate padding from edges
  * Only include the provided HEADLINE${opts.subline ? ' and SUBLINE' : ''}. No other text, no extra words, no hashtags.`;
  } else {
    // No headline provided - minimal text only
    typographySpec = `
- TYPOGRAPHY: Minimal. Only a small comma logo mark allowed. No captions/words/typography overlays.`;
  }

  // Build augmentation layer (deterministic, no LLM call)
  const augmentationLayer = `

---
RENDER SPEC (do not rewrite base prompt):
- Photorealistic 3D product render (not flat vector)
- Materials: chrome + glass + clearcoat gloss
- Lighting: studio softbox + rim light, strong specular highlights, reflections
- Comma shape constraint: punctuation mark like ',' (single dot + curved tail). NOT a question mark. No second dot.
${colorHint}
- Composition: ${opts?.composition || 'centered hero symbol'}, clean background, depth, soft shadows
- Style: ${opts?.style || 'modern professional'}
- Mood: ${opts?.mood || 'professional'}
- Format: 1:1 square, high detail, Instagram-ready
${typographySpec}`;

  return basePrompt + augmentationLayer;
}

/**
 * Generate Instagram image using Gemini's native image generation
 */
export async function generateInstagramImageWithNanoBanana(
  visualConcept: any,
  imagePrompt: string, // FIX: Now receives structured prompt, not caption
  brandName?: string,
  postContent?: any, // NEW: Full post content for deriving headline
  cinematicBrief?: CinematicBrief // Sprint 3: full director's brief for richer prompt
): Promise<{ imageUrl: string; requestId: string }> {

  log('============================================');
  log('INSTAGRAM IMAGE GENERATION (Gemini Image)');
  log('============================================');

  // Sprint 3: Prefer cinematic brief prompt over legacy visual_concept prompt
  const effectivePrompt = cinematicBrief?.image_generation_prompt?.trim() || imagePrompt;
  const effectiveColors = cinematicBrief
    ? {
        primary: cinematicBrief.color_palette.primary,
        secondary: cinematicBrief.color_palette.secondary,
        accent: cinematicBrief.color_palette.accent,
        background: cinematicBrief.color_palette.background,
      }
    : visualConcept?.color_palette;

  if (cinematicBrief) {
    log('[TERMINAL] 🎬 Using CinematicBrief for generation. Mood:', cinematicBrief.mood_word);
    log('[TERMINAL] 📸 Lighting:', cinematicBrief.lighting_setup);
    log('[TERMINAL] 🖼️ Composition:', cinematicBrief.composition_rule);
    log('[TERMINAL] 🎨 Reference:', cinematicBrief.photographer_reference);
  } else {
    log('[TERMINAL] 📝 Using legacy visual_concept prompt (no CinematicBrief provided)');
  }

  log('[TERMINAL] 🎨 Image prompt received:', effectivePrompt.substring(0, 150) + (effectivePrompt.length > 150 ? '...' : ''));
  log('[TERMINAL] 📏 Prompt length:', effectivePrompt.length, 'characters');

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error('Gemini API key required. Configure VITE_GEMINI_API_KEY for development or use backend API for production.');
  }

  if (import.meta.env.MODE === 'production') {
    console.warn('Image generation should be routed through backend API in production.');
  }

  try {
    const genAI = new GoogleGenAI({ apiKey });

    // Derive headline/subline from post content for on-image typography
    let headline: string | undefined;
    let subline: string | undefined;

    if (postContent) {
      const derived = deriveImageHeadline(postContent);
      headline = derived.headline;
      subline = derived.subline;
      
      log('[TERMINAL] 📰 Typography mode: ENABLED');
      log('[TERMINAL] 📝 Derived headline:', headline);
      if (subline) {
        log('[TERMINAL] 📝 Derived subline:', subline);
      }
    } else {
      log('[TERMINAL] 📰 Typography mode: DISABLED (no post content provided)');
    }

    // Extract options for augmentation layer
    // Sprint 3: CinematicBrief values take precedence over legacy visualConcept fields
    const augmentationOpts = {
      brandName,
      colors: effectiveColors,
      style: cinematicBrief
        ? `${cinematicBrief.composition_rule} — ${cinematicBrief.photographer_reference}`
        : (visualConcept?.layout_style || visualConcept?.style),
      mood: cinematicBrief
        ? `${cinematicBrief.mood_word}: ${cinematicBrief.mood_sentence}`
        : (visualConcept?.imagery?.mood || visualConcept?.mood),
      composition: cinematicBrief?.composition_rule || visualConcept?.composition?.balance,
      headline, // NEW: Pass derived headline
      subline   // NEW: Pass derived subline
    };

    // FIX: Apply Prompt Augmentation Layer (generation-time only, DB unchanged)
    // Base prompt (effectivePrompt) stays verbatim, augmentation appended
    const augmentedPrompt = buildAugmentedImagePrompt(effectivePrompt, augmentationOpts);

    // Sprint 3: CinematicBriefs use higher temperature for artistic variety
    const BRAND_IMAGE_TEMPERATURE = cinematicBrief ? 0.5 : 0.3;

    log('[TERMINAL] 🚀 Calling Gemini gemini-2.5-flash-image for image generation...');
    log('[TERMINAL] 📏 Base prompt length:', effectivePrompt.length, 'characters');
    log('[TERMINAL] 🔧 Augmented prompt length:', augmentedPrompt.length, 'characters (+' + (augmentedPrompt.length - effectivePrompt.length) + ' chars augmentation)');
    log('[TERMINAL] 🌡️ Temperature:', BRAND_IMAGE_TEMPERATURE, cinematicBrief ? '(elevated for cinematic variety)' : '(low for brand consistency)');
    log('[TERMINAL] 📝 Augmented prompt preview (first 200 chars):', augmentedPrompt.substring(0, 200) + '...');
    log('[TERMINAL] 🎯 Temperature:', BRAND_IMAGE_TEMPERATURE, '(low for consistency)');
    
    
    // ============================================
    // DETAILED DEBUG LOGGING FOR GEMINI IMAGE GENERATION
    // ============================================
    log('');
    log('[DEBUG] ==================== IMAGE GENERATION REQUEST ====================');
    log('[DEBUG] 1️⃣  MODEL NAME:', 'gemini-2.5-flash-image');
    log('[DEBUG] 2️⃣  FULL PROMPT (complete, not truncated):');
    log('[DEBUG] ─────────────────────────────────────────────────────────────────');
    log(augmentedPrompt);
    log('[DEBUG] ─────────────────────────────────────────────────────────────────');
    log('[DEBUG] 3️⃣  IMAGE SIZE / ASPECT RATIO:');
    log('[DEBUG]    - Aspect Ratio: 1:1 (Square - Instagram post format)');
    log('[DEBUG]    - Size: 1024x1024 (explicitly requested in prompt)');
    log('[DEBUG] 4️⃣  GENERATION PARAMETERS:');
    log('[DEBUG]    - seed: NOT SET (Gemini uses random seed per generation)');
    log('[DEBUG]    - steps/iterations: NOT CONFIGURABLE (model internal)');
    log('[DEBUG]    - guidance/CFG scale: NOT CONFIGURABLE (model internal)');
    log('[DEBUG]    - temperature:', BRAND_IMAGE_TEMPERATURE, '(LOW for consistency - was 0.9)');
    log('[DEBUG]    - topP: NOT CONFIGURABLE (model internal)');
    log('[DEBUG]    - topK: NOT CONFIGURABLE (model internal)');
    log('[DEBUG] 5️⃣  TEXT CONSTRAINTS:');
    log('[DEBUG]    - Rule: "No captions/words/typography overlays. A single comma logo mark is allowed."');
    log('[DEBUG]    - Changed from blanket "NO text" to allow logo marks');
    log('[DEBUG] 6️⃣  STYLE PRESET / MODE:');
    log('[DEBUG]    - style_preset: NOT SET (using prompt-based styling)');
    log('[DEBUG]    - mode: Standard image generation');
    log('[DEBUG]    - responseModalities: ["IMAGE", "TEXT"]');
    log('[DEBUG] 7️⃣  SYSTEM PROMPT / PREFIX / SUFFIX:');
    log('[DEBUG]    - systemInstruction: NOT SET (using inline prompt)');
    log('[DEBUG]    - Prefix: None');
    log('[DEBUG]    - Suffix: Technical Requirements (lean version)');
    log('[DEBUG] 8️⃣  REQUEST PAYLOAD STRUCTURE:');
    log('[DEBUG]    - Using canonical contents format: [{ role: "user", parts: [{ text: ... }] }]');
    const requestPayload = {
      model: 'gemini-2.5-flash-image',
      contents: [
        {
          role: 'user',
          parts: [{ text: augmentedPrompt }]
        }
      ],
      config: {
        responseModalities: ['IMAGE', 'TEXT'],
        temperature: BRAND_IMAGE_TEMPERATURE,
      }
    };
    log('[DEBUG]    Request structure:', JSON.stringify({
      model: requestPayload.model,
      contents: `[{ role: "user", parts: [{ text: "<${augmentedPrompt.length} chars>" }] }]`,
      config: requestPayload.config
    }, null, 2));
    log('[DEBUG]    API Key: [REDACTED - present: ' + (apiKey ? 'YES' : 'NO') + ']');
    log('[DEBUG] ===================================================================');
    log('');

    // Use Gemini's native image generation with responseModalities
    // FIX: Use canonical contents format with role and parts
    const response = await genAI.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: [
        {
          role: 'user',
          parts: [{ text: augmentedPrompt }]
        }
      ],
      config: {
        responseModalities: ['IMAGE', 'TEXT'],
        temperature: BRAND_IMAGE_TEMPERATURE, // FIX: 0.3 instead of 0.9 for consistency
      }
    });
    
    // ============================================
    // DETAILED DEBUG LOGGING FOR RESPONSE
    // ============================================
    log('');
    log('[DEBUG] ==================== IMAGE GENERATION RESPONSE ====================');
    log('[DEBUG] 📥 Response received from Gemini API');
    log('[DEBUG] 🔍 Response Metadata:');
    log('[DEBUG]    - Model used:', (response as any).model || 'NOT PROVIDED IN RESPONSE');
    log('[DEBUG]    - Model version:', (response as any).modelVersion || 'NOT PROVIDED IN RESPONSE');
    log('[DEBUG]    - Candidates count:', response.candidates?.length || 0);
    log('[DEBUG]    - Finish reason:', response.candidates?.[0]?.finishReason || 'NOT PROVIDED');
    log('[DEBUG]    - Safety ratings:', response.candidates?.[0]?.safetyRatings ? 'Present' : 'None');
    if (response.candidates?.[0]?.safetyRatings) {
      log('[DEBUG]    - Safety details:', JSON.stringify(response.candidates[0].safetyRatings, null, 2));
    }
    log('[DEBUG] 📊 Response Structure:');
    log('[DEBUG]    - Parts count:', response.candidates?.[0]?.content?.parts?.length || 0);
    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      parts.forEach((part: any, idx: number) => {
        log(`[DEBUG]    - Part ${idx + 1}:`, part.inlineData ? `Image (${part.inlineData.mimeType})` : part.text ? 'Text' : 'Unknown');
      });
    }
    log('[DEBUG] ===================================================================');
    log('');

    // Extract image from response
    if (parts) {
      for (const part of parts) {
        if ((part as any).inlineData?.mimeType?.startsWith('image/')) {
          const base64Data = (part as any).inlineData.data;
          const mimeType = (part as any).inlineData.mimeType;
          const imageUrl = `data:${mimeType};base64,${base64Data}`;

          log('Image generated successfully via Gemini');
          return {
            imageUrl,
            requestId: `gemini_image_${Date.now()}`
          };
        }
      }
    }

    // Fallback: If Gemini didn't return an image, use Pollinations.ai
    log('Gemini did not return image data, falling back to Pollinations.ai...');
    return await fallbackPollinationsGeneration(imagePrompt, brandName, apiKey);

  } catch (error: any) {
    console.error('Gemini image generation failed:', error?.message);
    log('Falling back to Pollinations.ai...');

    // Fallback to Pollinations.ai (reuse the already-obtained key)
    if (apiKey) {
      return await fallbackPollinationsGeneration(imagePrompt, brandName, apiKey);
    }
    throw error;
  }
}

/**
 * Fallback: Generate image prompt with Gemini, then use Pollinations.ai
 */
async function fallbackPollinationsGeneration(
  imagePrompt: string, // FIX: Renamed from caption to imagePrompt
  brandName?: string,
  apiKey?: string
): Promise<{ imageUrl: string; requestId: string }> {
  const genAI = new GoogleGenAI({ apiKey: apiKey! });

  const promptRequest = `Based on this content/prompt, create a detailed visual image prompt for AI image generation.

The prompt should describe a professional, visually striking image that represents the concept WITHOUT any text or words in the image.

Content/Prompt: "${imagePrompt}"
${brandName ? `Brand: ${brandName}` : ''}

Create a prompt that describes:
- The main visual scene or objects
- Color scheme and mood
- Composition and style
- NO text, NO words, NO letters in the image

Return ONLY the image generation prompt, nothing else.`;

  const response = await genAI.models.generateContent({
    model: 'gemini-2.0-flash',
    contents: promptRequest,
    config: { temperature: 0.8 }
  });

  const generatedPrompt = response.text?.trim() || imagePrompt; // FIX: Rename to avoid conflict, fallback to input
  const encodedPrompt = encodeURIComponent(generatedPrompt + ', professional Instagram post, modern design, NO text, NO words, NO typography');
  const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1024&height=1024&nologo=true&enhance=true&seed=${Date.now()}`;

  return {
    imageUrl,
    requestId: `pollinations_fallback_${Date.now()}`
  };
}

/**
 * Download helper function
 */
export function downloadImageFromUrl(imageUrl: string, filename: string) {
  const link = document.createElement('a');
  link.href = imageUrl;
  link.download = filename;
  link.click();
}
