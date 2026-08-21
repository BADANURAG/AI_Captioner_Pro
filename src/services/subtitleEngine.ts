import { WordItem, StyleConfig } from "../types";

export type UniversalTemplateConfig = StyleConfig;

export function normalizeTemplateConfig(config: Partial<StyleConfig> = {}): StyleConfig {
  const hasDropShadow = config.hasDropShadow ?? true;
  const hasTextStroke = config.hasTextStroke ?? false;
  const hasBackground = config.hasBackground ?? false;
  const effectCompat: StyleConfig["effects"] = {
    dropShadow: {
      enabled: hasDropShadow,
      color: config.dropShadowColor || "rgba(0,0,0,0.9)",
      x: config.dropShadowX ?? 0,
      y: config.dropShadowY ?? 4,
      blur: config.dropShadowBlur ?? 14,
    },
    stroke: {
      enabled: hasTextStroke,
      color: config.strokeColor || "#000000",
      width: config.strokeWidth ?? 1,
    },
    backgroundBox: {
      enabled: hasBackground,
      color: config.backgroundColor || "#000000",
      paddingX: config.backgroundWidthPad ?? 20,
      paddingY: config.backgroundHeightPad ?? 10,
      radius: config.borderRadius ?? 16,
      shadow: config.backgroundShadow ?? false,
    },
  };

  return {
    preset: config.preset || "captik-shadow",
    fontFamily: config.fontFamily || "Roboto",
    fontWeight: config.fontWeight || "900",
    fontSize: config.fontSize || 44,
    isBold: config.isBold ?? true,
    isItalic: config.isItalic ?? false,
    textCase: config.textCase || "none",
    textAlign: config.textAlign || "center",
    positionX: config.positionX ?? 50,
    positionY: config.positionY ?? 76,
    layoutMode: config.layoutMode || (config as any).layout || "splash",
    layout: (config as any).layout || config.layoutMode || "splash",
    fillType: config.fillType || "solid",
    solidColor: config.solidColor || config.textColor || "#FFFFFF",
    textColor: config.textColor || config.solidColor || "#FFFFFF",
    primaryColor: config.primaryColor || config.textColor || "#FFFFFF",
    gradient: config.gradient || {
      stops: [
        { color: "#06B6D4", offset: 0 },
        { color: "#3B82F6", offset: 1 },
      ],
      angle: 90,
      level: "char",
    },
    emphasisMode: config.emphasisMode || "spotlight",
    emphasisColor: config.emphasisColor || "#06B6D4",
    emphasisScale: config.emphasisScale || (config as any).emphasisSizeMultiplier || 2.0,
    emphasisFont: config.emphasisFont || config.emphasisFontFamily || config.fontFamily || "Roboto",
    emphasisFontFamily: config.emphasisFontFamily || config.emphasisFont || config.fontFamily || "Roboto",
    emphasisFontWeight: config.emphasisFontWeight || "900",
    emphasisTextCase: config.emphasisTextCase || "none",
    letterSpacing: config.letterSpacing ?? 0,
    wordSpacing: config.wordSpacing ?? 6,
    lineSpacing: config.lineSpacing ?? 1.0,
    hasDropShadow: hasDropShadow,
    dropShadowColor: config.dropShadowColor || "rgba(0,0,0,0.9)",
    dropShadowX: config.dropShadowX ?? 0,
    dropShadowY: config.dropShadowY ?? 4,
    dropShadowBlur: config.dropShadowBlur ?? 14,
    shadowLayers: config.shadowLayers || [{ color: "#000000", opacity: 90, x: 0, y: 4, blur: 14 }],
    hasTextStroke: hasTextStroke,
    strokeColor: config.strokeColor || "#000000",
    strokeOpacity: config.strokeOpacity ?? 100,
    strokeWidth: config.strokeWidth ?? 1,
    strokeOffset: config.strokeOffset ?? 0,
    hasBackground: hasBackground,
    backgroundColor: config.backgroundColor || "#000000",
    backgroundOpacity: config.backgroundOpacity ?? 50,
    borderRadius: config.borderRadius ?? 16,
    backgroundWidthPad: config.backgroundWidthPad ?? 20,
    backgroundHeightPad: config.backgroundHeightPad ?? 10,
    backgroundShadow: config.backgroundShadow ?? false,
    effects: effectCompat,
    wordsPerLine: config.wordsPerLine ?? 3,
    linesCount: config.linesCount ?? 1,
    behindSubject: config.behindSubject ?? false,
  };
}

export interface SplashLayoutResult {
  isSplash: true;
  topWords: WordItem[];
  splashWord: WordItem | null;
  bottomWords: WordItem[];
}

export interface CenterLayoutResult {
  isSplash: false;
  words: (WordItem & { isCurrentActive: boolean })[];
}

export type CaptionLayoutResult = SplashLayoutResult | CenterLayoutResult;

export function calculateCaptionLayout(
  words: WordItem[] = [],
  currentTime: number,
  config: StyleConfig
): CaptionLayoutResult {
  if (!words || words.length === 0) {
    return { isSplash: false, words: [] };
  }

  const activeWordIndex = words.findIndex(
    (w) => (currentTime >= w.start && currentTime <= w.end) || w.isEmphasized
  );

  const targetIndex = activeWordIndex !== -1 ? activeWordIndex : 0;
  const currentLayout = config.layoutMode || (config as any).layout || "splash";

  if (currentLayout === "splash") {
    const topWords = words.slice(0, targetIndex);
    const splashWord = words[targetIndex] || null;
    const bottomWords = words.slice(targetIndex + 1);

    return {
      isSplash: true,
      topWords,
      splashWord,
      bottomWords,
    };
  }

  return {
    isSplash: false,
    words: words.map((w, idx) => ({
      ...w,
      isCurrentActive: idx === targetIndex,
    })),
  };
}