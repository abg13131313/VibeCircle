/**
 * Simple AI Image Generation using Gemini
 * Direct API call to Gemini for image generation
 */

import { GoogleGenAI } from "@google/genai";

export interface AIImageResult {
  imageUrl: string;
  requestId: string;
  service: 'gemini';
  prompt_used: string;
}

/**
 * Generate AI image using Gemini API directly
 */
export async function generateRealAIImage(
  prompt: string,
  negativePrompt?: string
): Promise<AIImageResult> {
  console.log('🎨 Generating image with Gemini...');
  console.log('📝 Prompt:', prompt.substring(0, 200) + '...');
  
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || process.env.API_KEY;
  
  if (!apiKey) {
    throw new Error('Gemini API key not found');
  }
  
  try {
    const genAI = new GoogleGenAI({ apiKey });
    
    // Build enhanced prompt with negative keywords embedded
    const fullPrompt = `${prompt}. Style: professional Instagram post visual, modern design, clean composition, NO text, NO words, NO letters, NO typography in the image.`;
    
    console.log('⏳ Calling Gemini API...');
    console.log('🤖 Full prompt:', fullPrompt);
    
    // Use Gemini's imagen endpoint
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=' + apiKey, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `Generate a professional Instagram image based on this description. Return ONLY the image, no text overlays:\n\n${fullPrompt}`
          }]
        }],
        generationConfig: {
          temperature: 0.9,
          topK: 40,
          topP: 0.95,
        }
      })
    });
    
    console.log('📊 API Response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ API Error:', errorText);
      throw new Error(`Gemini API error: ${response.status}`);
    }
    
    const result = await response.json();
    console.log('📊 Response received:', result);

    // Extract image data from the response
    const candidates = result.candidates;
    if (candidates && candidates.length > 0) {
      const parts = candidates[0].content?.parts;
      if (parts) {
        for (const part of parts) {
          if (part.inlineData?.mimeType?.startsWith('image/')) {
            const base64Data = part.inlineData.data;
            const mimeType = part.inlineData.mimeType;
            const imageUrl = `data:${mimeType};base64,${base64Data}`;
            return {
              imageUrl,
              requestId: `gemini-${Date.now()}`,
              service: 'gemini' as const,
              prompt_used: fullPrompt
            };
          }
        }
      }
    }

    // If no image was found in the response, throw a descriptive error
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
