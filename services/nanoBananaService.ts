/**
 * SIMPLE Instagram Image Generation
 * 
 * FLOW:
 * 1. Get Instagram post caption
 * 2. Use Gemini to create image prompt from caption context
 * 3. Send prompt to Pollinations.ai image service
 * 4. Display image
 */

import { GoogleGenAI } from "@google/genai";

// Helper to log to both console and terminal
function log(message: string, ...args: any[]) {
  console.log(message, ...args);
  // Also log to terminal via fetch to server (if you have a logging endpoint)
  // For now, console.log will show in browser devtools
}

/**
 * Generate Instagram image from post caption
 */
export async function generateInstagramImageWithNanoBanana(
  visualConcept: any,
  caption: string,
  brandName?: string
): Promise<{ imageUrl: string; requestId: string }> {
  
  log('🚀 ============================================');
  log('🚀 SIMPLE INSTAGRAM IMAGE GENERATION');
  log('🚀 ============================================');
  log('📝 Caption:', caption.substring(0, 100) + '...');
  
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || process.env.API_KEY;
  
  if (!apiKey) {
    console.error('❌ No API key found');
    throw new Error('Gemini API key required');
  }
  
  try {
    // STEP 1: Use Gemini to create image prompt from caption
    log('🤖 STEP 1: Creating image prompt with Gemini...');
    
    const genAI = new GoogleGenAI({ apiKey });
    const model = 'gemini-2.0-flash'; // Use stable model
    
    const promptRequest = `Based on this Instagram post caption, create a detailed visual image prompt for AI image generation. 

The prompt should describe a professional, visually striking image that represents the concept WITHOUT any text or words in the image.

Caption: "${caption}"

Create a prompt that describes:
- The main visual scene or objects
- Color scheme and mood
- Composition and style
- NO text, NO words, NO letters in the image

Return ONLY the image generation prompt, nothing else.`;
    
    log('📡 Calling Gemini API with model:', model);
    
    const response = await genAI.models.generateContent({
      model,
      contents: promptRequest,
      config: {
        temperature: 0.8,
      }
    });
    
    const imagePrompt = response.text?.trim() || '';
    log('✅ Image prompt created');
    log('📝 Prompt:', imagePrompt.substring(0, 200) + '...');
    
    // STEP 2: Generate image using Pollinations.ai
    log('🎨 STEP 2: Generating image...');
    
    const encodedPrompt = encodeURIComponent(imagePrompt + ', professional Instagram post, modern design, NO text, NO words, NO typography');
    const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1024&height=1024&nologo=true&enhance=true&seed=${Date.now()}`;
    
    log('🌐 Image URL generated');
    log('✅ COMPLETE!');
    log('🚀 ============================================');
    
    return {
      imageUrl: imageUrl,
      requestId: `instagram_${Date.now()}`
    };
    
  } catch (error: any) {
    console.error('❌ Error:', error?.message);
    throw error;
  }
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
