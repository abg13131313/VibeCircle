/**
 * Simple AI Image Generation using Gemini
 * Direct API call to Gemini for image generation
 *
 * Sprint 3: Updated to accept full CinematicBrief for art-director-quality briefs.
 * Falls back to raw prompt string for backward compatibility.
 */

import { GoogleGenAI } from "@google/genai";
import type { CinematicBrief } from "../types";

export interface AIImageResult {
  imageUrl: string;
  requestId: string;
  service: 'gemini';
  prompt_used: string;
  cinematic_brief?: CinematicBrief;  // Sprint 3: attached brief for display in ContentViewer
}

/**
 * Generate AI image using Gemini API directly.
 *
 * Sprint 3: Accepts an optional CinematicBrief. When present, the full director's
 * brief is used as the generation prompt (platform-safe, with negative prompts).
 * Falls back to raw `prompt` string for backward compatibility.
 */
export async function generateRealAIImage(
  prompt: string,
  negativePrompt?: string,
  cinematicBrief?: CinematicBrief
): Promise<AIImageResult> {
  console.log('🎨 Generating image with Gemini...');

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error('Gemini API key not found. Configure VITE_GEMINI_API_KEY for development or use backend API for production.');
  }

  if (import.meta.env.MODE === 'production') {
    console.warn('Image generation should be routed through backend API in production.');
  }

  // Sprint 3: Use cinematic brief when available for art-director-quality output
  let fullPrompt: string;
  if (cinematicBrief) {
    fullPrompt = [
      cinematicBrief.image_generation_prompt,
      `Composition: ${cinematicBrief.composition_rule}.`,
      `Lighting: ${cinematicBrief.lighting_setup}.`,
      `Primary color: ${cinematicBrief.color_palette.primary}. Background: ${cinematicBrief.color_palette.background}.`,
      `Style reference: ${cinematicBrief.photographer_reference}.`,
      cinematicBrief.film_reference ? `Cinematic reference: ${cinematicBrief.film_reference}.` : '',
      `Mood: ${cinematicBrief.mood_word}. ${cinematicBrief.mood_sentence}.`,
      `Platform: ${cinematicBrief.platform_spec.platform.replace(/_/g, ' ')}, ${cinematicBrief.platform_spec.dimensions}. ${cinematicBrief.platform_spec.safe_zone}`,
      'NO text, words, letters, typography, watermarks in the image.',
    ]
      .filter(Boolean)
      .join('\n');
    negativePrompt = cinematicBrief.negative_prompt;
    console.log('📋 Using CinematicBrief for generation. Mood:', cinematicBrief.mood_word);
  } else {
    fullPrompt = `${prompt}. Style: professional social media visual, modern design, clean composition, NO text, NO words, NO letters, NO typography in the image.`;
    console.log('📝 Using raw prompt:', prompt.substring(0, 200) + '...');
  }

  console.log('⏳ Calling Gemini API...');

  try {
    const genAI = new GoogleGenAI({ apiKey });

    const response = await genAI.models.generateContent({
      model: 'gemini-2.0-flash-exp',
      contents: `Generate a professional social media image based on this director's brief. Return ONLY the image, no text overlays:\n\n${fullPrompt}`,
      config: {
        responseModalities: ['IMAGE', 'TEXT'],
        temperature: 0.9,
      }
    });

    // Extract image data from the response
    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if ((part as any).inlineData?.mimeType?.startsWith('image/')) {
          const base64Data = (part as any).inlineData.data;
          const mimeType = (part as any).inlineData.mimeType;
          const imageUrl = `data:${mimeType};base64,${base64Data}`;
          return {
            imageUrl,
            requestId: `gemini-${Date.now()}`,
            service: 'gemini' as const,
            prompt_used: fullPrompt,
            cinematic_brief: cinematicBrief,
          };
        }
      }
    }

    throw new Error('Gemini response did not contain image data');

  } catch (error: any) {
    console.error('❌ Gemini generation failed:', error?.message);
    throw error;
  }
}

/**
 * Download image from URL and convert to blob URL
 * This ensures images can be downloaded locally
 */
export async function downloadAndConvertToBlob(imageUrl: string): Promise<string> {
  try {
    console.log('📥 Downloading image to convert to blob...');
    
    const response = await fetch(imageUrl);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`);
    }
    
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    
    console.log('✅ Image converted to blob URL');
    
    return blobUrl;
    
  } catch (error) {
    console.error('❌ Failed to convert image to blob:', error);
    // Return original URL as fallback
    return imageUrl;
  }
}

/**
 * Test if Hugging Face service is accessible
 */
export async function testHuggingFaceService(): Promise<boolean> {
  try {
    const testUrl = 'https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-xl-base-1.0';
    const response = await fetch(testUrl, { method: 'HEAD' });
    return response.ok || response.status === 503; // 503 means model is loading
  } catch (error) {
    console.error('❌ Hugging Face service test failed:', error);
    return false;
  }
}
