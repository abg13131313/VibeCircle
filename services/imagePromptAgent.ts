/**
 * AI Image Prompt Generator Agent
 * 
 * This agent analyzes the Instagram post content and visual concept to create
 * a detailed, professional image generation prompt for AI image services.
 */

import { GoogleGenAI } from "@google/genai";

export interface ImagePromptAnalysis {
  core_message: string;
  visual_metaphor?: string;
  visual_style: string;
  key_elements: string[];
  mood_and_tone: string;
  color_scheme: string;
  composition: string;
  final_prompt: string;
  structured_prompt?: any; // Detailed JSON structure for advanced prompts
  negative_prompt?: string;
}

/**
 * Generate a professional image prompt by analyzing the post content
 * This agent understands context and creates stunning visual prompts
 */
export async function generateImagePromptFromContext(
  caption: string,
  visualConcept: any,
  brandName?: string
): Promise<ImagePromptAnalysis> {
  console.log('🤖 Starting AI Image Prompt Agent...');
  
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  if (!apiKey) {
    console.warn('No Gemini API key - using fallback prompt generation');
    return generateFallbackPrompt(caption, visualConcept, brandName);
  }

  if (import.meta.env.MODE === 'production') {
    console.warn('Image prompt generation should be routed through backend API in production.');
  }

  try {
    const genAI = new GoogleGenAI({ apiKey });
    const model = "gemini-2.0-flash-exp";
    
    // Create comprehensive context for the AI agent
    const systemInstruction = `You are an expert AI image prompt engineer specializing in creating STUNNING VISUAL concepts for Instagram posts.

CRITICAL RULES:
❌ NEVER include text, words, typography, or captions in the image
✅ ALWAYS create DETAILED VISUAL SCENES with specific objects and compositions
✅ The caption is displayed SEPARATELY - create PURE VISUAL ART

YOUR MISSION:
Analyze the Instagram post and create a HIGHLY DETAILED, STRUCTURED image generation prompt that describes every visual element precisely.

ANALYSIS PROCESS:

1. UNDERSTAND THE CORE MESSAGE
   Extract the main concept/theme (not the literal text)
   Example: "Clutter-free interface" → Visual: Minimalist dashboard floating in dark space
   Example: "Consistency beats intensity" → Visual: Steady flame vs explosive firework

2. IDENTIFY VISUAL METAPHORS
   What scenes/objects represent this concept?
   What contrasts or compositions convey the message?
   What symbolic elements create emotional impact?

3. BUILD DETAILED SCENE DESCRIPTION
   - Main subject (dashboard, abstract shapes, objects, etc.)
   - Composition and layout (symmetrical, rule of thirds, etc.)
   - Specific visual elements (what objects are visible?)
   - Colors and materials (specific hex codes, textures)
   - Lighting setup (ambient, studio, dramatic, soft)
   - Camera angle and depth of field
   - Mood and atmosphere
   - Technical rendering style

4. CREATE STRUCTURED JSON PROMPT
   Build a detailed JSON object with all visual specifications

IMPORTANT RULES:
❌ NO TEXT, NO WORDS, NO LETTERS, NO TYPOGRAPHY in the image
❌ NO QUOTES OR CAPTIONS displayed visually
✅ DESCRIBE VISUAL SCENES with specific objects and compositions
✅ USE METAPHORS - objects and scenes that represent concepts
✅ BE SPECIFIC - exact colors, materials, lighting, camera angles
✅ CREATE CINEMATIC, PROFESSIONAL VISUALS
✅ USE the color palette from visual_concept
✅ MATCH the style from visual_concept (3D, photorealistic, abstract, etc.)

EXAMPLE OUTPUT STRUCTURE:
For a post about "clean fintech design":
{
  "style": "ultra-realistic, cinematic fintech design",
  "scene": "a minimalist, high-end fintech dashboard interface floating in a dark, quiet environment",
  "composition": {
    "layout": "perfectly symmetrical",
    "spacing": "generous negative space",
    "focus": "central dashboard panel with subtle data visualization"
  },
  "interface_design": {
    "elements": ["clean line graphs", "subtle numerical indicators", "structured grid"],
    "colors": "deep charcoal background, soft graphite greys, muted steel blues",
    "typography": "modern sans-serif (IN INTERFACE, not as overlay text)"
  },
  "lighting": {
    "mood": "quiet, controlled, stable",
    "style": "soft ambient lighting with gentle highlights"
  },
  "emotion": "calm confidence, structural stability",
  "camera": {"angle": "slightly elevated frontal view", "depth_of_field": "shallow"},
  "avoid": ["neon colors", "trading tickers", "human faces", "busy dashboards"]
}

OUTPUT FORMAT (JSON):
{
  "core_message": "One sentence explaining the concept",
  "visual_metaphor": "The visual metaphor/scene chosen",
  "visual_style": "Art style (photorealistic, 3D render, cinematic, abstract)",
  "structured_prompt": {
    "style": "Overall artistic style and rendering approach",
    "scene": "Main scene description - what is the primary visual",
    "composition": {
      "layout": "How elements are arranged",
      "spacing": "Use of negative space",
      "focus": "What draws the eye"
    },
    "visual_elements": {
      "main_objects": ["Specific object 1", "Specific object 2"],
      "colors": "Exact color palette with hex codes if possible",
      "materials": "Materials and textures (glass, metal, matte, glossy)",
      "effects": ["Visual effects like glow, particles, depth"]
    },
    "lighting": {
      "mood": "Emotional tone of lighting",
      "style": "Lighting technique",
      "contrast": "High/low contrast description"
    },
    "camera": {
      "angle": "Camera perspective",
      "depth_of_field": "Focus and blur characteristics"
    },
    "emotion": "Overall emotional atmosphere",
    "avoid": ["Things to explicitly avoid"]
  },
  "key_elements": ["Element 1", "Element 2", "Element 3"],
  "mood_and_tone": "Emotional atmosphere",
  "color_scheme": "Color description",
  "composition": "Layout approach",
  "final_prompt": "COMPLETE 200+ word descriptive prompt that converts structured_prompt into a flowing narrative description for AI image generation",
  "negative_prompt": "text, words, letters, typography, quotes, captions, writing, font, sentences, paragraphs, characters, alphabet, human faces, people, blurry, low quality"
}`;

    const userPrompt = `Analyze this Instagram post and create a stunning image generation prompt:

POST CAPTION:
${caption}

VISUAL CONCEPT:
${JSON.stringify(visualConcept, null, 2)}

BRAND NAME: ${brandName || 'Not provided'}

Create a detailed image prompt that will generate a scroll-stopping Instagram visual that perfectly represents this message.`;

    console.log('🎨 Sending to Gemini for prompt analysis...');
    
    const response = await genAI.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.8, // Higher creativity for visual concepts
      }
    });
    
    const result = JSON.parse(response.text || '{}');
    
    console.log('✅ AI Image Prompt generated successfully!');
    console.log('📝 Core message:', result.core_message);
    console.log('🎨 Visual style:', result.visual_style);
    console.log('💡 Key elements:', result.key_elements);
    
    if (result.structured_prompt) {
      console.log('');
      console.log('🎭 STRUCTURED VISUAL PROMPT:');
      console.log(JSON.stringify(result.structured_prompt, null, 2));
      console.log('');
    }
    
    console.log('📝 Final Narrative Prompt for AI:');
    console.log(result.final_prompt?.substring(0, 300) + '...');
    
    return result;
    
  } catch (error) {
    console.error('❌ AI prompt generation failed:', error);
    return generateFallbackPrompt(caption, visualConcept, brandName);
  }
}

/**
 * Fallback prompt generation if AI agent fails
 * Creates visual-only prompts with NO TEXT
 */
function generateFallbackPrompt(
  caption: string,
  visualConcept: any,
  brandName?: string
): ImagePromptAnalysis {
  // Extract core concept (not the literal text)
  const firstSentence = caption.split(/[.!?]/)[0] || caption.substring(0, 100);
  
  // Identify visual metaphors based on common themes
  let visualMetaphor = 'abstract geometric composition with depth and dimension';
  let visualElements = ['Floating geometric shapes', 'Gradient atmosphere', 'Soft glowing particles'];
  
  // Detect themes and create appropriate metaphors
  const lowerCaption = caption.toLowerCase();
  
  if (lowerCaption.includes('focus') || lowerCaption.includes('clarity') || lowerCaption.includes('chaos')) {
    visualMetaphor = 'centered glass sphere with organized elements inside, surrounded by swirling chaotic particles';
    visualElements = ['Transparent glass sphere', 'Organized geometric core', 'Swirling particle system'];
  } else if (lowerCaption.includes('growth') || lowerCaption.includes('progress') || lowerCaption.includes('journey')) {
    visualMetaphor = 'upward staircase or path with glowing endpoint, showing progression and ascent';
    visualElements = ['Ascending path or stairs', 'Glowing destination', 'Motion trails'];
  } else if (lowerCaption.includes('time') || lowerCaption.includes('patience') || lowerCaption.includes('consistency')) {
    visualMetaphor = 'steady burning flame next to fading firework, showing consistency vs intensity';
    visualElements = ['Steady candle flame', 'Fading explosive sparks', 'Time-lapse effect'];
  } else if (lowerCaption.includes('choice') || lowerCaption.includes('decision') || lowerCaption.includes('path')) {
    visualMetaphor = 'fork in the road or diverging paths with different atmospheres';
    visualElements = ['Diverging pathways', 'Contrasting environments', 'Dramatic lighting'];
  } else if (lowerCaption.includes('build') || lowerCaption.includes('create') || lowerCaption.includes('construct')) {
    visualMetaphor = 'building blocks or foundation being constructed with architectural precision';
    visualElements = ['Stacking geometric blocks', 'Architectural structure', 'Construction in progress'];
  }
  
  const colors = visualConcept?.color_palette || {};
  const layoutStyle = visualConcept?.layout_style?.replace(/_/g, ' ') || 'centered composition';
  const mood = visualConcept?.imagery?.mood || 'sophisticated and professional';
  const style = visualConcept?.imagery?.style?.replace(/_/g, ' ') || '3D render';
  
  // Build color description
  const colorDesc = colors.primary 
    ? `using ${colors.primary} as primary color, ${colors.secondary || 'complementary tones'} as secondary, ${colors.accent || 'vibrant accents'} for highlights`
    : 'modern gradient color palette with depth';
  
  // Get design trends
  const trends = visualConcept?.trend_application?.current_trends || ['modern', 'clean', 'professional'];
  
  // Create the VISUAL-ONLY prompt (NO TEXT)
  const finalPrompt = `Professional ${style} style Instagram visual in ${layoutStyle}. 
Visual metaphor: ${visualMetaphor}. 
Key elements: ${visualElements.join(', ')}. 
Color scheme: ${colorDesc}. 
Atmosphere: ${mood}, ${visualConcept?.imagery?.treatment || 'cinematic quality'}. 
Lighting: dramatic studio lighting with soft shadows and highlights. 
Effects: ${trends.includes('glassmorphism') ? 'glassmorphic frosted materials, ' : ''}volumetric lighting, subtle glow effects, depth of field. 
Style: ${trends.join(', ')}, modern design aesthetic, Instagram-ready composition. 
Technical: octane render, ray tracing, high resolution, professional photography quality, trending on Dribbble and Behance. 
Composition: balanced and visually striking, negative space for impact. 
IMPORTANT: Pure visual art with NO text, NO words, NO typography, NO captions - only visual metaphors and symbolic elements.`;
  
  return {
    core_message: firstSentence,
    visual_metaphor: visualMetaphor,
    visual_style: style,
    key_elements: visualElements,
    mood_and_tone: mood,
    color_scheme: colorDesc,
    composition: layoutStyle,
    final_prompt: finalPrompt,
    negative_prompt: 'text, words, letters, typography, quotes, captions, writing, font, sentences, paragraphs, people, faces, blurry, low quality, amateur'
  };
}
