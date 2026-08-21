export interface WordItem {
  id?: string;
  word: string;
  text?: string; // Alias for word
  start: number;
  end: number;
  isEmphasized?: boolean;
  color?: string;
  localStyles?: Partial<StyleConfig>;
}

export interface CaptionLine {
  id: string;
  start: number;
  end: number;
  words: WordItem[];
  customPosition?: { x: number; y: number };
  behindSubject?: boolean;
}

export type PresetType =
  | "captik-glow" | "captik-shadow" | "captik" | "delhi" | "illusion" | "editor-masala"
  | "aura" | "swiss" | "the-big-red" | "scribble" | "archives" | "blockbuster" | "ali-abdaal"
  | "clean-motion" | "bubble-style" | "hormozi-style" | "editing-skool" | "mr-beast-1"
  | "mr-beast-2" | "iman-gadzhi" | "devin-jatho" | "highlighted-word" | "clean-glow"
  | "captik-clean" | "black-punch" | "captik-word" | "pixelated-word" | "liquid-glass"
  | "tabahi" | "deep-glow" | "seedha-saadha" | "thora-cinematic" | "big-reveal"
  | "gradient_shadow" | "hormozi" | "mrbeast" | "deepglow" | "aliabdaal" | "liquidglass"
  | "editorial" | "cyber" | "neon" | "pill";

export interface ShadowLayer {
  color: string;
  opacity: number;
  x: number;
  y: number;
  blur: number;
}

export interface LegacyEffectConfig {
  dropShadow: {
    enabled: boolean;
    color: string;
    x: number;
    y: number;
    blur: number;
  };
  stroke: {
    enabled: boolean;
    color: string;
    width: number;
  };
  backgroundBox: {
    enabled: boolean;
    color: string;
    paddingX: number;
    paddingY: number;
    radius: number;
    shadow: boolean;
  };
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
  emphasisTextCase: "none" | "uppercase" | "capitalize" | "lowercase";
  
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

  // Legacy nested config compatibility
  effects: LegacyEffectConfig;
  
  // Layout Modes
  layoutMode: "splash" | "center";
  layout?: "splash" | "center";
  chunkSize?: number;
  wordsPerLine: number;
  linesCount: 1 | 2;
  behindSubject?: boolean;
}

export interface Project {
  id: string;
  title: string;
  videoFileName: string;
  duration: number;
  createdAt: string;
  transcript: WordItem[];
  lines: CaptionLine[];
  styleConfig: StyleConfig;
}