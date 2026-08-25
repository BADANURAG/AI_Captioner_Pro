import { StyleConfig, WordItem } from "../types";
import { BUILTIN_TEMPLATES } from "../data/templatesData";

export type UniversalTemplateConfig = StyleConfig;

export function normalizeTemplateConfig(config: Partial<StyleConfig> = {}): StyleConfig {
  const fallback = BUILTIN_TEMPLATES[0].config as StyleConfig;

  return {
    preset: config.preset || "captik-shadow",
    fontFamily: config.fontFamily || fallback.fontFamily,
    fontWeight: config.fontWeight || fallback.fontWeight,
    fontSize: config.fontSize || fallback.fontSize,
    isBold: config.isBold ?? true,
    isItalic: config.isItalic ?? false,
    textCase: config.textCase || fallback.textCase,
    textAlign: config.textAlign || "center",
    positionX: config.positionX ?? 50,
    positionY: config.positionY ?? 76,
    layoutMode: config.layoutMode || config.layout || fallback.layout || "splash",
    layout: config.layout || config.layoutMode || fallback.layout || "splash",
    fillType: config.fillType || "solid",
    solidColor: config.solidColor || config.textColor || fallback.primaryColor,
    textColor: config.textColor || config.solidColor || fallback.primaryColor,
    primaryColor: config.primaryColor || config.textColor || fallback.primaryColor,
    gradient: config.gradient || {
      stops: [
        { color: "#FACC15", offset: 0 },
        { color: "#F59E0B", offset: 1 },
      ],
      angle: 90,
      level: "char",
    },
    emphasisMode: config.emphasisMode || fallback.emphasisMode,
    emphasisColor: config.emphasisColor || fallback.emphasisColor,
    emphasisScale: config.emphasisScale || fallback.emphasisScale,
    emphasisFont: config.emphasisFont || config.emphasisFontFamily || fallback.fontFamily,
    emphasisFontFamily: config.emphasisFontFamily || config.emphasisFont || fallback.fontFamily,
    emphasisFontWeight: config.emphasisFontWeight || "900",
    emphasisTextCase: config.emphasisTextCase || "none",
    letterSpacing: config.letterSpacing ?? 0,
    wordSpacing: config.wordSpacing ?? 6,
    lineSpacing: config.lineSpacing ?? 1.0,
    hasDropShadow: config.hasDropShadow ?? fallback.effects.dropShadow.enabled,
    dropShadowColor: config.dropShadowColor || fallback.effects.dropShadow.color,
    dropShadowX: config.dropShadowX ?? fallback.effects.dropShadow.x,
    dropShadowY: config.dropShadowY ?? fallback.effects.dropShadow.y,
    dropShadowBlur: config.dropShadowBlur ?? fallback.effects.dropShadow.blur,
    shadowLayers: config.shadowLayers || [{ color: "#000000", opacity: 85, x: 0, y: 4, blur: 12 }],
    hasTextStroke: config.hasTextStroke ?? fallback.effects.stroke.enabled,
    strokeColor: config.strokeColor || fallback.effects.stroke.color,
    strokeOpacity: config.strokeOpacity ?? 100,
    strokeWidth: config.strokeWidth ?? fallback.effects.stroke.width,
    strokeOffset: config.strokeOffset ?? 0,
    hasBackground: config.hasBackground ?? fallback.effects.backgroundBox.enabled,
    backgroundColor: config.backgroundColor || fallback.effects.backgroundBox.color,
    backgroundOpacity: config.backgroundOpacity ?? 50,
    borderRadius: config.borderRadius ?? fallback.effects.backgroundBox.radius,
    backgroundWidthPad: config.backgroundWidthPad ?? fallback.effects.backgroundBox.paddingX,
    backgroundHeightPad: config.backgroundHeightPad ?? fallback.effects.backgroundBox.paddingY,
    backgroundShadow: config.backgroundShadow ?? false,
    wordsPerLine: config.wordsPerLine ?? 3,
    linesCount: config.linesCount ?? 1,
    behindSubject: config.behindSubject ?? false,
    effects: config.effects || {
      dropShadow: {
        enabled: config.hasDropShadow ?? fallback.effects.dropShadow.enabled,
        color: config.dropShadowColor || fallback.effects.dropShadow.color,
        x: config.dropShadowX ?? fallback.effects.dropShadow.x,
        y: config.dropShadowY ?? fallback.effects.dropShadow.y,
        blur: config.dropShadowBlur ?? fallback.effects.dropShadow.blur,
      },
      stroke: {
        enabled: config.hasTextStroke ?? fallback.effects.stroke.enabled,
        color: config.strokeColor || fallback.effects.stroke.color,
        width: config.strokeWidth ?? fallback.effects.stroke.width,
      },
      backgroundBox: {
        enabled: config.hasBackground ?? fallback.effects.backgroundBox.enabled,
        color: config.backgroundColor || fallback.effects.backgroundBox.color,
        radius: config.borderRadius ?? fallback.effects.backgroundBox.radius,
        paddingX: config.backgroundWidthPad ?? fallback.effects.backgroundBox.paddingX,
        paddingY: config.backgroundHeightPad ?? fallback.effects.backgroundBox.paddingY,
        shadow: config.backgroundShadow ?? false,
      },
    },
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

/**
 * Splits caption words into layout blocks based on strict word emphasis (ignoring speech playback time).
 */
export function calculateCaptionLayout(
  words: WordItem[] = [],
  currentTime: number,
  config: StyleConfig
): CaptionLayoutResult {
  if (!words || !Array.isArray(words) || words.length === 0) {
    return { isSplash: false, words: [] };
  }

  // STRICT WORD EMPHASIS: Only find user-flagged keyword
  const emphasizedIndex = words.findIndex((w) => Boolean(w.isEmphasized));
  const targetIndex = emphasizedIndex !== -1 ? emphasizedIndex : -1;
  const currentLayout = config.layoutMode || config.layout || "splash";

  if (currentLayout === "splash" && targetIndex !== -1) {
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