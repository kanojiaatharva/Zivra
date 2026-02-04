import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

export type PromptPlan = {
  imagePrompts: string[]; // 4 prompts
  videoPrompt: string; // for veo-3.1
};

// Check if Gemini API key is available
function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

// Get Gemini model
function getGeminiModel() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
  return genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: SchemaType.OBJECT,
        properties: {
          imagePrompts: {
            type: SchemaType.ARRAY,
            items: { type: SchemaType.STRING },
            description: 'Array of exactly 4 image prompts for fashion photography',
          },
          videoPrompt: {
            type: SchemaType.STRING,
            description: 'Single video prompt for 6-second looping fashion video',
          },
        },
        required: ['imagePrompts', 'videoPrompt'],
      },
    },
  });
}

function normalizeGender(input: unknown): 'woman' | 'man' | 'neutral' {
  const s = String(input ?? '').trim().toLowerCase();
  if (s === 'woman' || s === 'female' || s === 'w') return 'woman';
  if (s === 'man' || s === 'male' || s === 'm') return 'man';
  return 'neutral';
}

function genderPhrase(g: 'woman' | 'man' | 'neutral') {
  if (g === 'woman') return 'a female fashion model';
  if (g === 'man') return 'a male fashion model';
  return 'an androgynous fashion model';
}

// Determine the appropriate model action based on clothing category
function getModelAction(category: string, productName: string): string {
  const lowerCat = category.toLowerCase();
  const lowerName = productName.toLowerCase();

  // Dresses, gowns, skirts - elegant spin/twirl
  if (lowerCat.includes('dress') || lowerName.includes('dress') ||
    lowerCat.includes('gown') || lowerName.includes('gown') ||
    lowerCat.includes('skirt') || lowerName.includes('skirt')) {
    return 'The model performs a graceful slow 360-degree turn, allowing the fabric to flow naturally, then returns to the exact starting pose';
  }

  // Jackets, coats, blazers - open/close motion
  if (lowerCat.includes('jacket') || lowerName.includes('jacket') ||
    lowerCat.includes('coat') || lowerName.includes('coat') ||
    lowerCat.includes('blazer') || lowerName.includes('blazer')) {
    return 'The model subtly adjusts the lapels, does a slow quarter turn showing the profile, then smoothly returns to the exact starting pose';
  }

  // T-shirts, shirts, tops - subtle pose shift
  if (lowerCat.includes('shirt') || lowerName.includes('shirt') ||
    lowerCat.includes('top') || lowerName.includes('top') ||
    lowerCat.includes('tee') || lowerName.includes('tee') ||
    lowerCat.includes('t-shirt') || lowerName.includes('t-shirt')) {
    return 'The model does a smooth slow 360-degree turn showcasing the fit from all angles, with subtle natural arm movement, then returns to the exact starting pose';
  }

  // Pants, jeans, trousers - walking or leg movement
  if (lowerCat.includes('pant') || lowerName.includes('pant') ||
    lowerCat.includes('jean') || lowerName.includes('jean') ||
    lowerCat.includes('trouser') || lowerName.includes('trouser')) {
    return 'The model takes a slow confident step forward and back, showing the drape and fit of the pants, then returns to the exact starting pose';
  }

  // Suits, formal wear - professional turn
  if (lowerCat.includes('suit') || lowerName.includes('suit') ||
    lowerCat.includes('formal') || lowerName.includes('formal')) {
    return 'The model does a slow elegant 360-degree turn with a subtle button adjustment, showcasing the tailored fit, then returns to the exact starting pose';
  }

  // Default for general apparel - smooth 360 turn
  return 'The model performs a smooth slow 360-degree turn showcasing the garment from all angles, with natural subtle movement, then returns to the exact starting pose';
}

export async function buildPromptsWithGpt5(params: {
  productName: string;
  category?: string;
  modelGender?: 'woman' | 'man' | 'neutral';
  referenceImage?: Buffer;
}): Promise<PromptPlan> {
  const productName = params.productName || 'apparel item';
  const category = params.category || 'apparel';
  const modelAction = getModelAction(category, productName);
  const modelGender = normalizeGender(params.modelGender);
  const modelGenderPhrase = genderPhrase(modelGender);

  // Fallback prompts if no API key
  const fallbackPrompts: PromptPlan = {
    imagePrompts: [
      `Ultra-realistic studio fashion photo of ${modelGenderPhrase} wearing the exact ${productName} from the reference image. Use ONE consistent model identity across all outputs (same person, face, hair, styling). Full-body FRONT view, centered, neutral standing pose. Clean seamless neutral background, soft diffused lighting, sharp focus. Portrait orientation (9:16).`,
      `Ultra-realistic studio fashion photo of the SAME ${modelGenderPhrase} wearing the exact ${productName} from the reference image. Full-body 3/4 angle editorial pose, slight turn to camera. Same background + lighting. Portrait orientation (9:16).`,
      `Ultra-realistic studio fashion photo of the SAME ${modelGenderPhrase} wearing the exact ${productName} from the reference image. Full-body BACK view, show fit + seams. Same background + lighting. Portrait orientation (9:16).`,
      `Ultra-realistic studio fashion photo of the SAME ${modelGenderPhrase} wearing the exact ${productName} from the reference image. Mid-shot detail emphasis: texture + stitching + hardware, still worn. Same background + lighting. Portrait orientation (9:16).`,
    ],
    videoPrompt:
      `A 6-second seamless looping portrait video of ${modelGenderPhrase} wearing the exact ${productName} from the reference image. Use the SAME model identity as the images. ${modelAction}. Clean seamless neutral studio background, professional fashion video lighting. The video MUST begin and end on the EXACT same frame as the provided input image for a perfect seamless loop. Portrait orientation (9:16 vertical). Smooth cinematic motion. No audio. No text overlays. No watermarks.`,
  };

  // If no Gemini key, return fallback
  if (!hasGeminiKey()) {
    console.log('[PromptBuilder] No GEMINI_API_KEY found, using fallback prompts');
    return fallbackPrompts;
  }

  try {
    const model = getGeminiModel();

    const userPrompt = [
      `Product name: ${productName}`,
      `Category: ${category}`,
      `Model gender: ${modelGender} (must be consistent across ALL outputs)`,
      '',
      'You are a world-class prompt engineer for AI fashion photography and video generation. Create prompts for AI fashion content generation:',
      '',
      '## IMAGE PROMPTS (exactly 4)',
      'Each prompt is for google/nano-banana image generator.',
      'CRITICAL REQUIREMENTS:',
      '- A human fashion model MUST be wearing the product (no flat lay, no mannequin, no product-only packshot)',
      '- The model gender MUST match exactly: ' + modelGender + ' (do NOT switch genders)',
      '- Use ONE consistent model identity across ALL outputs (same person/face/hair/skin tone/styling)',
      '- High-end fashion ecommerce/editorial quality (clean, premium, Zara/H&M-style studio)',
      '- Clean seamless neutral studio background (same background + lighting style across all 4)',
      '- Natural hands/anatomy, realistic fabric, crisp seams, no warped logos, no extra text',
      '- Portrait orientation (9:16), full quality, sharp focus',
      '- IMPORTANT: The generator will be provided reference images. Treat reference image #1 as the product identity. If a second reference image is provided, treat it as the model/poster identity to keep the SAME model.',
      '',
      'The 4 prompts should be:',
      '1. Full-body FRONT view, centered, neutral standing pose (this becomes the video base frame)',
      '2. Full-body 3/4 angle editorial pose',
      '3. Full-body 3/4 angle editorial pose',
      '4. Mid-shot detail view (texture, stitching, hardware) while still worn',
      '',
      '## VIDEO PROMPT (exactly 1)',
      'For google/veo-3.1 video generator.',
      'CRITICAL REQUIREMENTS:',
      '- PORTRAIT orientation (9:16 vertical, NOT landscape)',
      '- 6 seconds duration',
      '- SAME model identity and gender as the images',
      `- The model MUST perform this action (make it loopable): ${modelAction}`,
      '- The motion must START and END on the EXACT same pose/frame for a perfect seamless loop',
      '- Camera: locked-off tripod (no zooms), subtle natural motion only from the model (no shaky cam)',
      '- Lighting: premium studio fashion lighting (soft key + gentle fill), neutral background',
      '- Add micro-actions to feel alive but keep loopability (e.g., subtle breathing, tiny fabric sway)',
      '- No audio, no text overlays, no watermarks, no extra logos added',
      '- Do not change the garment/color/pattern/branding; preserve the exact product identity',
      '',
      'Return JSON with: imagePrompts (array of 4 strings), videoPrompt (string)',
    ].join('\n');

    console.log('[PromptBuilder] Calling Gemini API with structured JSON output...');

    const result = await model.generateContent(userPrompt);
    const content = result.response.text();

    if (!content) {
      console.error('[PromptBuilder] Gemini returned empty content');
      return fallbackPrompts;
    }

    console.log('[PromptBuilder] Gemini raw response:', content.substring(0, 200) + '...');

    const parsed = JSON.parse(content) as { imagePrompts: string[]; videoPrompt: string };

    // Validate the parsed response
    if (!Array.isArray(parsed.imagePrompts) || typeof parsed.videoPrompt !== 'string') {
      console.error('[PromptBuilder] Invalid JSON structure from Gemini');
      return fallbackPrompts;
    }

    // Ensure exactly 4 image prompts
    let imagePrompts = parsed.imagePrompts.filter((p): p is string => typeof p === 'string' && p.trim() !== '');
    if (imagePrompts.length < 4) {
      // Pad with fallback prompts if needed
      while (imagePrompts.length < 4) {
        imagePrompts.push(fallbackPrompts.imagePrompts[imagePrompts.length]);
      }
    } else if (imagePrompts.length > 4) {
      imagePrompts = imagePrompts.slice(0, 4);
    }

    const finalResult: PromptPlan = {
      imagePrompts,
      videoPrompt: parsed.videoPrompt.trim() || fallbackPrompts.videoPrompt,
    };

    console.log('[PromptBuilder] Successfully generated prompts via Gemini');
    console.log('[PromptBuilder] Image prompts count:', finalResult.imagePrompts.length);
    console.log('[PromptBuilder] Video prompt length:', finalResult.videoPrompt.length);

    return finalResult;
  } catch (error) {
    console.error('[PromptBuilder] Gemini API error:', error);
    console.log('[PromptBuilder] Falling back to default prompts');
    return fallbackPrompts;
  }
}
