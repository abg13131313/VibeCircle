/**
 * Instagram Image Generation using Gemini gemini-2.5-flash-image (native image generation)
 *
 * FLOW:
 * 1. Get Instagram post caption
 * 2. Use Gemini gemini-2.5-flash-image to generate image directly
 * 3. Return base64 image data URL
 */

import { GoogleGenAI } from "@google/genai";

// Helper to log to both console and terminal
function log(message: string, ...args: any[]) {
  console.log(message, ...args);
}

/**
 * Generate Instagram image using Gemini's native image generation
 */
export async function generateInstagramImageWithNanoBanana(
  visualConcept: any,
  caption: string,
  brandName?: string
): Promise<{ imageUrl: string; requestId: string }> {

  log('============================================');
  log('INSTAGRAM IMAGE GENERATION (Gemini Image)');
  log('============================================');
  log('Caption:', caption.substring(0, 100) + '...');

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || process.env.API_KEY;

  if (!apiKey) {
    console.error('No API key found');
    throw new Error('Gemini API key required');
  }

  try {
    const genAI = new GoogleGenAI({ apiKey });

    // Build a detailed image generation prompt
    const visualContext = visualConcept ? `
Visual concept details:
- Style: ${visualConcept.style || 'modern and professional'}
- Colors: ${visualConcept.colors || 'brand colors'}
- Mood: ${visualConcept.mood || 'professional'}
- Composition: ${visualConcept.composition || 'centered'}
` : '';

    const imagePrompt = `Generate a professional, visually striking Instagram post image for this content:

Caption: "${caption}"
${brandName ? `Brand: ${brandName}` : ''}
${visualContext}

Requirements:
- Professional Instagram-quality visual
- Modern, clean design with strong visual impact
- NO text, NO words, NO letters, NO typography in the image
- Rich colors and engaging composition
- Square format (1:1 aspect ratio)
- High quality, detailed imagery`;

    log('Calling Gemini gemini-2.5-flash-image for image generation...');

    // Use Gemini's native image generation with responseModalities
    const response = await genAI.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: imagePrompt,
      config: {
        responseModalities: ['IMAGE', 'TEXT'],
        temperature: 0.9,
      }
    });

    // Extract image from response
    const parts = response.candidates?.[0]?.content?.parts;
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
    return await fallbackPollinationsGeneration(caption, brandName, apiKey);

  } catch (error: any) {
    console.error('Gemini image generation failed:', error?.message);
    log('Falling back to Pollinations.ai...');

    // Fallback to Pollinations.ai
    const apiKey2 = import.meta.env.VITE_GEMINI_API_KEY || process.env.API_KEY;
    if (apiKey2) {
      return await fallbackPollinationsGeneration(caption, brandName, apiKey2);
    }
    throw error;
  }
}

/**
 * Fallback: Generate image prompt with Gemini, then use Pollinations.ai
 */
async function fallbackPollinationsGeneration(
  caption: string,
  brandName?: string,
  apiKey?: string
): Promise<{ imageUrl: string; requestId: string }> {
  const genAI = new GoogleGenAI({ apiKey: apiKey! });

  const promptRequest = `Based on this Instagram post caption, create a detailed visual image prompt for AI image generation.

The prompt should describe a professional, visually striking image that represents the concept WITHOUT any text or words in the image.

Caption: "${caption}"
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

  const imagePrompt = response.text?.trim() || '';
  const encodedPrompt = encodeURIComponent(imagePrompt + ', professional Instagram post, modern design, NO text, NO words, NO typography');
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
