export interface ViralTitle {
  title: string;
  viralityScore: number;
  reasoning: string;
}

export enum AspectRatio {
  Square = "1:1",
  Portrait = "9:16",
  Landscape = "16:9"
}

export enum ThumbnailStyle {
  MrBeast = "High Contrast, Expressive Face, Bright Colors",
  Minimalist = "Clean, Negative Space, Bold Text",
  ThreeDRender = "3D Render, Pixar Style, Claymorphism, Bright Studio Lighting",
  Vlog = "Natural lighting, Bokeh background, Selfie angle",
  Documentary = "Cinematic, Gritty, Dark Vignette",
  TechReview = "Clean Product Shot, Blurred Background, Tech Specs Overlay",
  Educational = "Infographic style, Icons, Split Screen",
  Versus = "Split Screen, Comparison, Red vs Blue, High Contrast",
  ComicBook = "Bold Outlines, Halftone patterns, Pop Art",
  Anime = "Anime Style, Vibrant Colors, Cel Shaded, Dramatic Angles"
}

export interface ThumbnailConfig {
  prompt: string;
  style: ThumbnailStyle;
  ratio: AspectRatio;
  generatedImageUrls: string[];
  selectedImageIndex: number;
  referenceImage?: string; // Base64
  analyzedStyle?: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface ScriptData {
  originalText: string;
  rewrittenText: string;
  audioUrl?: string;
  selectedVoice: string;
  chatHistory: ChatMessage[];
}

export interface SEOData {
  title: string;
  description: string;
  hashtags: string[];
  keywords: string[];
  pinnedComment: string;
  instagramCaption: string;
}

export interface AppState {
  step: number;
  isLoading: boolean;
  error: string | null;
  inputMode: 'text' | 'video';
  inputText: string;
  inputVideoData: string | null; // Base64
  videoMimeType: string;
  transcript: string | null;
  
  // Data generated across steps
  generatedTitles: ViralTitle[];
  selectedTitle: string | null;
  thumbnailConfig: ThumbnailConfig;
  scriptData: ScriptData;
  seoData: SEOData | null;
}

export const VOICES = [
  { name: 'Fenrir', label: 'Fenrir (Energetic Storyteller - Viral/Vlogs)' },
  { name: 'Charon', label: 'Charon (Deep Narrator - Mystery/Facts)' },
  { name: 'Kore', label: 'Kore (Calm Explainer - Edu/Tech)' },
  { name: 'Puck', label: 'Puck (Witty/Casual - Commentary)' },
  { name: 'Zephyr', label: 'Zephyr (Soft/Emotional - Storytime)' },
  { name: 'Aoede', label: 'Aoede (Elegant/Professional - News/Finance)' },
  { name: 'Leda', label: 'Leda (Warm/Approachable - Lifestyle/Health)' },
  { name: 'Orion', label: 'Orion (Bold/Assertive - Motivation/Gym)' },
];