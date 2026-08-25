export interface WordItem {
  id?: string;
  word: string;
  text?: string;
  start: number;
  end: number;
  isEmphasized?: boolean;
  color?: string;
  localStyles?: Partial<StyleConfig>;
}

export type WordToken = WordItem;

export interface CaptionLine {
  id: string;
  start: number;
  end: number;
  words: WordItem[];
  customPosition?: { x: number; y: number };
  behindSubject?: boolean;
}

export interface VideoClipSegment {
  id: string;
  name: string;
  start: number;
  end: number;
  thumbnailUrl?: string;
}

export interface TrimRange {
  id: string;
  start: number;
  end: number;
  isDeleted: boolean;
}

export interface SiteSettings {
  autoCorrectEnabled: boolean;
  autoSaveIntervalSec: number;
  defaultAspectRatio: "9:16" | "16:9" | "1:1";
}

export type PresetType =
  | "captik-glow" | "captik-shadow" | "captik" | "delhi" | "illusion" | "editor-masala"
  | "aura" | "swiss" | "the-big-red" | "scribble" | "archives" | "blockbuster" | "ali-abdaal"
  | "clean-motion" | "bubble-style" | "hormozi-style" | "editing-skool" | "mr-beast-1"
  | "mr-beast-2" | "iman-gadzhi" | "devin-jatho" | "highlighted-word" | "clean-glow"
  | "captik-clean" | "black-punch" | "captik-word" | "pixelated-word" | "liquid-glass"
  | "tabahi" | "deep-glow" | "seedha-saadha" | "thora-cinematic" | "big-reveal"
  | "gradient_shadow" | "hormozi" | "mrbeast" | "deepglow" | "aliabdaal" | "liquidglass" | "editorial" | "cyber";

export interface ShadowLayer {
  color: string;
  opacity: number;
  x: number;
  y: number;
  blur: number;
}

export interface GradientStop {
  color: string;
  offset: number;
}

export interface GradientConfig {
  stops: GradientStop[];
  angle: number;
  level: "word" | "char";
}

export interface StyleConfig {
  preset?: string;
  
  // Typography
  fontFamily: string;
  fontWeight: string;
  fontSize: number;
  isBold?: boolean;
  isItalic?: boolean;
  
  // Formatting
  textCase: "none" | "uppercase" | "capitalize" | "lowercase";
  textAlign: "left" | "center" | "right";
  
  // Placement
  positionX: number;
  positionY: number;
  
  // Color & Gradient
  fillType: "solid" | "gradient";
  solidColor: string;
  textColor: string;
  primaryColor: string;
  gradient: GradientConfig;
  
  // Emphasis & Spotlight System
  emphasisMode: "emphasize" | "spotlight";
  emphasisColor: string;
  emphasisScale: number;
  emphasisFont?: string;
  emphasisFontFamily?: string;
  emphasisFontWeight?: string;
  emphasisTextCase?: "none" | "uppercase" | "capitalize" | "lowercase";
  
  // Spacing
  letterSpacing: number;
  wordSpacing: number;
  lineSpacing: number;
  
  // Effects
  hasDropShadow: boolean;
  dropShadowColor: string;
  dropShadowBlur: number;
  dropShadowX: number;
  dropShadowY: number;
  shadowLayers: ShadowLayer[];
  
  hasTextStroke: boolean;
  strokeColor: string;
  strokeOpacity: number;
  strokeWidth: number;
  strokeOffset: number;
  
  hasBackground: boolean;
  backgroundColor: string;
  backgroundOpacity: number;
  borderRadius: number;
  backgroundWidthPad: number;
  backgroundHeightPad: number;
  backgroundShadow: boolean;
  
  // Layout Modes
  layoutMode: "splash" | "center";
  layout?: "splash" | "center";
  wordsPerLine: number;
  linesCount: 1 | 2;
  chunkSize?: number;
  behindSubject?: boolean;

  effects: {
    dropShadow: { enabled: boolean; color: string; x: number; y: number; blur: number };
    stroke: { enabled: boolean; color: string; width: number };
    backgroundBox: { enabled: boolean; color: string; radius: number; paddingX: number; paddingY: number; shadow: boolean };
  };
}

export interface Project {
  id: string;
  title: string;
  videoFileName: string;
  duration: number;
  createdAt: string;
  updatedAt?: string;
  transcript: WordItem[];
  lines: CaptionLine[];
  styleConfig: StyleConfig;
}