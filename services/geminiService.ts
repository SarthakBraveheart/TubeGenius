import { GoogleGenAI, Type, Modality } from "@google/genai";
import { ViralTitle, AspectRatio, ThumbnailStyle, SEOData, ChatMessage } from "../types";

// Helper to get AI instance
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// 0. Transcribe Video Audio (New)
export const transcribeVideo = async (
  videoBase64: string,
  mimeType: string
): Promise<string> => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: videoBase64
            }
          },
          { text: "Transcribe the audio from this video verbatim. Return only the transcription text." }
        ]
      }
    });
    return response.text || "";
  } catch (error) {
    console.error("Transcription failed", error);
    return "";
  }
};

// 1. Analyze Input and Generate Titles
export const generateViralTitles = async (
  text: string, 
  videoBase64: string | null,
  videoMime: string,
  transcript: string | null
): Promise<ViralTitle[]> => {
  const ai = getAI();
  
  const prompt = `
    Analyze this content. 
    Generate 10 highly viral YouTube video titles relevant to the niche.
    Assign a 'viralityScore' (0-100) to each based on click-through potential, emotional hook, and curiosity gap.
    Provide a short 'reasoning' for why it works.
  `;

  const parts: any[] = [{ text: prompt }];
  
  if (videoBase64) {
    parts.push({
      inlineData: {
        mimeType: videoMime,
        data: videoBase64
      }
    });
    if (transcript) {
        parts.push({ text: `Video Transcript: ${transcript.slice(0, 10000)}` });
    }
  } else {
    parts.push({ text: `Content Context: ${text}` });
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash", 
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            viralityScore: { type: Type.NUMBER },
            reasoning: { type: Type.STRING }
          },
          required: ["title", "viralityScore", "reasoning"]
        }
      }
    }
  });

  return JSON.parse(response.text || "[]");
};

// 2. Generate Image Prompt from Context
export const generateThumbnailPromptSuggestion = async (
  context: string,
  selectedTitle: string
): Promise<string> => {
  const ai = getAI();
  const prompt = `
    Based on this video context: "${context.slice(0, 500)}..." 
    and this title: "${selectedTitle}",
    Describe a visually striking, high-click-through-rate YouTube thumbnail image.
    Keep the description concise (under 40 words) and focused on visual elements.
    Do not include text overlays in the description, just the imagery.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt
  });

  return response.text || "A shocked person pointing at a glowing object in a dark room.";
};

// 2.5 Enhance Prompt
export const enhanceThumbnailPrompt = async (rawPrompt: string): Promise<string> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Rewrite the following image prompt to be highly detailed, professional, and artistic for a high-quality YouTube thumbnail generation. Include details about lighting, texture, composition, and mood. Keep it under 60 words. \n\nOriginal: ${rawPrompt}`
  });
  return response.text || rawPrompt;
};

// 2.6 Extract Image Style (New)
export const extractImageStyle = async (imageBase64: string): Promise<string> => {
  const ai = getAI();
  const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/png",
              data: base64Data
            }
          },
          { text: "Analyze the visual style, art direction, lighting, and composition of this image. Describe it in a way that can be used as a style reference prompt for generating similar images. Keep it concise (under 30 words)." }
        ]
      }
    });
    return response.text || "";
  } catch (error) {
    console.error("Style extraction failed", error);
    return "";
  }
};

// 3. Generate Thumbnail Image
export const generateThumbnailImage = async (
  prompt: string,
  style: ThumbnailStyle,
  ratio: AspectRatio,
  analyzedStyle?: string
): Promise<string[]> => {
  const ai = getAI();
  
  // Construct a rich prompt with strict negative instructions regarding text
  let fullPrompt = `Create a YouTube thumbnail. Style: ${style}. Scene: ${prompt}. High quality, 8k resolution, trending on artstation.`;
  
  if (analyzedStyle) {
    fullPrompt += ` Visual Reference Style: ${analyzedStyle}.`;
  }

  fullPrompt += ` IMPORTANT: Do NOT add any text, words, letters, logos, YouTube icons, or UI overlays unless they are explicitly requested in the scene description. Keep the image clean of generated text.`;

  // Define a single generation task
  const generateOne = async () => {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-image",
        contents: {
          parts: [{ text: fullPrompt }]
        },
        config: {
          imageConfig: {
            aspectRatio: ratio,
          }
        }
      });
      // Extract image
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
      return null;
    } catch (e) {
      console.error("Image generation failed", e);
      return null;
    }
  };

  // Run two requests in parallel to get 2 variants
  const results = await Promise.all([generateOne(), generateOne()]);
  const validResults = results.filter(img => img !== null) as string[];
  
  if (validResults.length === 0) {
    throw new Error("No images generated");
  }

  return validResults;
};

// 3.5 Edit Thumbnail Image
export const editThumbnailImage = async (
  imageBase64: string,
  changeRequest: string,
): Promise<string> => {
  const ai = getAI();
  // Strip prefix if present (data:image/png;base64,) to get raw base64
  const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: "image/png",
            data: base64Data
          }
        },
        { text: `Edit this image: ${changeRequest}. Keep the style consistent. Do not add unwanted text.` }
      ]
    }
  });

   // Extract image
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  
  throw new Error("No image generated from edit");
}

// 4. Generate/Rewrite Script (Smart Logic)
export const generateViralScript = async (
  title: string,
  originalInput: string,
  videoBase64: string | null,
  videoMime: string,
  transcript: string | null
): Promise<string> => {
  const ai = getAI();

  let parts: any[] = [];
  
  const systemInstruction = `
    You are an expert YouTube scriptwriter for the Indian audience.
    Your Goal: Write a highly engaging, viral-worthy script in **Hinglish** (a natural, conversational mix of Hindi and English).
    
    Logic:
    1. If the input is a short topic: Expand it into a full, detailed script.
    2. If the input is a draft script: Rewrite it to remove fluff, increase retention, and make it punchy.
    3. If a video is provided: Analyze the video visuals/audio, create a summary/narrative script based on the video content that matches the new Title.

    Structure:
    - **Hook (0-10s):** Grab attention immediately.
    - **Intro:** Set the context fast.
    - **Body:** Deliver value/entertainment in a storytelling format.
    - **CTA:** Strong Call to Action.
    
    Tone: Conversational, energetic, and relatable.
  `;

  parts.push({ text: `Target Video Title: "${title}"` });
  
  if (videoBase64) {
    parts.push({ 
        inlineData: { 
            mimeType: videoMime, 
            data: videoBase64 
        } 
    });
    if (transcript) {
        parts.push({ text: `Transcript of the video: "${transcript}"` });
    }
    parts.push({ text: "Instruction: Analyze this video (and transcript if available) and write a viral script in Hinglish based on its content." });
  } else {
    parts.push({ text: `User Input (Topic or Draft): "${originalInput.slice(0, 50000)}"` });
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: { parts },
    config: {
        systemInstruction
    }
  });

  return response.text || "";
};

// 4.5 Chat with Script Editor (New)
export const refineScriptWithChat = async (
  currentScript: string,
  userMessage: string,
  history: ChatMessage[]
): Promise<{ reply: string; updatedScript: string | null }> => {
  const ai = getAI();
  
  const systemInstruction = `
    You are a professional YouTube script editor assistant.
    The user will ask you to modify the current script (e.g., "make it funnier", "shorten the intro") or ask questions about it.
    
    Rules:
    1. If the user asks for a change, APPLY it to the "Current Script" provided in context.
    2. Return a JSON response with:
       - "response": A short, friendly message confirming the change or answering the question.
       - "updatedScript": The FULL updated script if you made changes. If no changes were made (e.g., just answering a question), return null.
    3. Maintain the Hinglish tone if present.
  `;

  // Format history for context (simplify for single turn prompt with context)
  const historyText = history.slice(-6).map(msg => `${msg.role.toUpperCase()}: ${msg.text}`).join('\n');

  const parts = [
    { text: `Current Script:\n${currentScript}\n\n` },
    { text: `Conversation History:\n${historyText}\n\n` },
    { text: `User Instruction: ${userMessage}` }
  ];

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: { parts },
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          response: { type: Type.STRING },
          updatedScript: { type: Type.STRING, nullable: true }
        },
        required: ["response"]
      }
    }
  });

  const result = JSON.parse(response.text || '{"response": "Error processing request", "updatedScript": null}');
  return {
    reply: result.response,
    updatedScript: result.updatedScript
  };
};

// 5. Generate TTS Audio
export const generateTTS = async (text: string, voiceName: string): Promise<string> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName }
        }
      }
    }
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("No audio generated");
  
  return `data:audio/mp3;base64,${base64Audio}`; 
};

export const generateTTSData = async (text: string, voiceName: string): Promise<string> => {
     const ai = getAI();
     const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                prebuiltVoiceConfig: { voiceName }
                }
            }
        }
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || "";
}


// 6. Generate SEO Metadata
export const generateSEOMetadata = async (script: string, title: string): Promise<SEOData> => {
  const ai = getAI();
  const prompt = `
    Based on the script and selected title: "${title}",
    Generate optimized SEO metadata for YouTube and Instagram.
  `;
  
  // Using Text part for context
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
        { text: prompt },
        { text: `Script Context: ${script.slice(0, 3000)}` }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: "Final optimized SEO title" },
          description: { type: Type.STRING, description: "YouTube video description (min 100 words)" },
          hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
          keywords: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Comma separated tags for backend" },
          pinnedComment: { type: Type.STRING, description: "Engagement driving comment" },
          instagramCaption: { type: Type.STRING }
        },
        required: ["title", "description", "hashtags", "keywords", "pinnedComment", "instagramCaption"]
      }
    }
  });

  return JSON.parse(response.text || "{}");
};