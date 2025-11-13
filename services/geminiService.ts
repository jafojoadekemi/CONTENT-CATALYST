import { GoogleGenAI, Type } from '@google/genai';
import { Tone, GeneratedPosts, AspectRatio, Script } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const postSchema = {
  type: Type.OBJECT,
  properties: {
    text: {
      type: Type.STRING,
      description: 'The full text content for the social media post, including hashtags where appropriate.'
    },
    imagePrompt: {
      type: Type.STRING,
      description: 'A detailed, creative prompt to generate a visually appealing and relevant image for this post.'
    }
  },
  required: ['text', 'imagePrompt']
};

const scriptSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'A catchy title for the script.'
    },
    scriptContent: {
      type: Type.STRING,
      description: 'The full script content, formatted using Markdown. Include scene headings (e.g., INT. OFFICE - DAY), character names in uppercase, and dialogue.'
    },
    imagePrompt: {
      type: Type.STRING,
      description: 'A detailed prompt for an AI image generator to create a title card image that visually represents the script\'s theme.'
    }
  },
  required: ['title', 'scriptContent', 'imagePrompt']
};


export async function generateSocialPosts(idea: string, tone: Tone): Promise<GeneratedPosts> {
  const prompt = `
    Based on the following idea and tone, generate social media content tailored for LinkedIn, Twitter/X, and Instagram.
    The output must be a valid JSON object.

    Idea: "${idea}"
    Tone: "${tone}"

    For each platform, provide:
    1.  'text': The post content.
        - LinkedIn: Professional, longer-form, insightful.
        - Twitter/X: Short, punchy, engaging, under 280 characters.
        - Instagram: Visually-focused caption with relevant hashtags.
    2.  'imagePrompt': A detailed prompt for an AI image generator that captures the essence of the post.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          linkedin: postSchema,
          twitter: postSchema,
          instagram: postSchema
        },
        required: ['linkedin', 'twitter', 'instagram']
      }
    }
  });

  const jsonText = response.text.trim();
  try {
    return JSON.parse(jsonText) as GeneratedPosts;
  } catch (e) {
    console.error("Failed to parse Gemini JSON response:", jsonText);
    throw new Error("The AI returned an invalid format. Please try again.");
  }
}

export async function generateScript(idea: string, tone: Tone): Promise<Script> {
  const prompt = `
    You are an expert screenwriter. Based on the following idea and tone, generate a short video script in standard screenplay format.
    The output must be a valid JSON object.

    Idea: "${idea}"
    Tone: "${tone}"

    Provide the following:
    1. 'title': A short, catchy, and cinematic title for the script.
    2. 'scriptContent': The full script content, meticulously formatted using Markdown. Adhere to standard screenplay format:
        - SCENE HEADINGS: In all caps (e.g., INT. COFFEE SHOP - DAY).
        - ACTION LINES: Describe the scene and character actions in present tense.
        - CHARACTER NAMES: In all caps, centered above their dialogue.
        - DIALOGUE: The words the characters speak.
        - PARENTHETICALS: Brief descriptions of tone or action within dialogue, in parentheses (e.g., (whispering)).
    3. 'imagePrompt': A detailed, artistic prompt for an AI image generator to create a visually stunning title card or movie poster image that captures the script's core theme and mood.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: scriptSchema
    }
  });

  const jsonText = response.text.trim();
  try {
    return JSON.parse(jsonText) as Script;
  } catch (e) {
    console.error("Failed to parse Gemini JSON response for script:", jsonText);
    throw new Error("The AI returned an invalid format for the script. Please try again.");
  }
}

export async function generateImage(prompt: string, aspectRatio: AspectRatio): Promise<string> {
  const response = await ai.models.generateImages({
    model: 'imagen-4.0-generate-001',
    prompt: prompt,
    config: {
      numberOfImages: 1,
      outputMimeType: 'image/jpeg',
      aspectRatio: aspectRatio,
    },
  });

  if (response.generatedImages && response.generatedImages.length > 0) {
    const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
    return `data:image/jpeg;base64,${base64ImageBytes}`;
  }
  throw new Error('Image generation failed.');
}

export async function transcribeAudioFile(audioData: string, mimeType: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: {
      parts: [
        { text: "Transcribe this audio. Return only the transcribed text." },
        { inlineData: { mimeType, data: audioData } }
      ]
    },
  });

  const text = response.text;
  if (text) {
    return text;
  } else {
    throw new Error('Transcription returned empty result.');
  }
}