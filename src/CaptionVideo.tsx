import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, delayRender, continueRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Video } from "@remotion/media";
import { WordItem, CaptionLine, StyleConfig } from "./types";
import { defaultStyleConfig } from "./presets";

export type { WordItem, CaptionLine, StyleConfig };
import { normalizeTemplateConfig, calculateCaptionLayout } from "./services/subtitleEngine";
import defaultCaptions from "./captions.json";

export interface CaptionVideoProps {
  transcript?: WordItem[];
  lines?: CaptionLine[];
  styleConfig?: StyleConfig;
  videoSrc?: string;
  customPosition?: { x: number; y: number };
}

export const CaptionVideo: React.FC<CaptionVideoProps> = React.memo(({
  transcript = defaultCaptions as WordItem[],
  lines,
  styleConfig = defaultStyleConfig,
  videoSrc = "test_video.mp4",
  customPosition,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [fontHandle] = useState(() => delayRender("Loading caption fonts"));
  const currentTime = frame / fps;

  const cfg = useMemo(() => normalizeTemplateConfig(styleConfig), [styleConfig]);
  const wordsList = transcript && transcript.length > 0 ? transcript : defaultCaptions;

  const activeChunk = useMemo(() => {
    if (lines && lines.length > 0) {
      return lines.find((l) => currentTime >= l.start && currentTime <= l.end) as CaptionLine | null;
    }
    const size = 3;
    for (let i = 0; i < wordsList.length; i += size) {
      const group = wordsList.slice(i, i + size) as WordItem[];
      const start = group[0]?.start || 0;
      const end = group[group.length - 1]?.end || 0;
      if (currentTime >= start && currentTime <= end) {
        return { start, end, words: group, id: `c-${i}` } as CaptionLine;
      }
    }
    return null;
  }, [lines, wordsList, currentTime]);

  const posX = customPosition?.x ?? activeChunk?.customPosition?.x ?? cfg.positionX;
  const posY = customPosition?.y ?? activeChunk?.customPosition?.y ?? cfg.positionY;

  // Dynamic Google Font Injection
  const dynamicFonts = useMemo(() => {
    const fontsToLoad = new Set([cfg.fontFamily, cfg.emphasisFont]);
    wordsList.forEach((w: WordItem) => {
      if (w.localStyles?.fontFamily) fontsToLoad.add(w.localStyles.fontFamily);
      if (w.localStyles?.emphasisFont) fontsToLoad.add(w.localStyles.emphasisFont);
    });
    const fontQueries = Array.from(fontsToLoad)
      .filter((f): f is string => Boolean(f))
      .map((f) => `family=${f.replace(/ /g, "+")}:ital,wght@0,300..900;1,300..900`)
      .join("&");
    return `https://fonts.googleapis.com/css2?${fontQueries}&display=swap`;
  }, [cfg, wordsList]);

  useEffect(() => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      continueRender(fontHandle);
    };
    const timeout = window.setTimeout(finish, 10000);
    Promise.resolve(document.fonts?.ready).catch(() => undefined).finally(() => {
      window.clearTimeout(timeout);
      finish();
    });
    return () => window.clearTimeout(timeout);
  }, [fontHandle]);

  const resolvedVideoSrc = useMemo(() => {
    if (!videoSrc) return staticFile("test_video.mp4");
    if (/^(https?:|blob:|data:|\/)/i.test(videoSrc)) return videoSrc;
    if (videoSrc.startsWith("uploads/")) return `http://localhost:5000/${videoSrc}`;
    return staticFile(videoSrc);
  }, [videoSrc]);

  // Compute Layout (Splash vs Center)
  const layoutData = useMemo(() => {
    if (!activeChunk || !activeChunk.words || activeChunk.words.length === 0) return null;
    return calculateCaptionLayout(activeChunk.words, currentTime, cfg);
  }, [activeChunk, currentTime, cfg]);

  const transformCase = (str: string, targetCase: string | undefined) => {
    const caseMode = targetCase ?? "none";
    if (caseMode === "uppercase") return str.toUpperCase();
    if (caseMode === "lowercase") return str.toLowerCase();
    if (caseMode === "capitalize") {
      return str.replace(/\b\w/g, (c) => c.toUpperCase());
    }
    return str;
  };

  const shadowStyle = cfg.effects.dropShadow.enabled
    ? `${cfg.effects.dropShadow.x}px ${cfg.effects.dropShadow.y}px ${cfg.effects.dropShadow.blur}px ${cfg.effects.dropShadow.color}`
    : "none";

  const strokeStyle = cfg.effects.stroke.enabled
    ? `${cfg.effects.stroke.width}px ${cfg.effects.stroke.color}`
    : undefined;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000000" }}>
      <link href={dynamicFonts} rel="stylesheet" />
      <Video
        src={resolvedVideoSrc}
        fallbackOffthreadVideoProps={{ pauseWhenBuffering: true }}
        muted
        style={{ width: "100%", height: "100%" }}
      />

      {/* Caption Overlay Container */}
      {layoutData && (
        <div
          style={{
            position: "absolute",
            top: `${posY}%`,
            left: `${posX}%`,
            transform: "translate(-50%, -50%)",
            width: "fit-content",
            maxWidth: "92%",
            display: "inline-flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: cfg.textAlign,
            pointerEvents: "none",
            backgroundColor: cfg.effects.backgroundBox.enabled ? cfg.effects.backgroundBox.color : "transparent",
            padding: cfg.effects.backgroundBox.enabled
              ? `${cfg.effects.backgroundBox.paddingY}px ${cfg.effects.backgroundBox.paddingX}px`
              : "0",
            borderRadius: cfg.effects.backgroundBox.enabled ? `${cfg.effects.backgroundBox.radius}px` : "0",
            boxShadow: cfg.effects.backgroundBox.enabled && cfg.effects.backgroundBox.shadow ? "0 8px 24px rgba(0,0,0,0.6)" : "none",
            boxSizing: "border-box",
            zIndex: cfg.behindSubject ? 1 : 10,
          }}
        >
          {layoutData.isSplash ? (
            /* ── 1. SPLASH LAYOUT (Top Context -> Hero Splash -> Bottom Context) ── */
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px" }}>
              {/* Top Line (Base Words in Primary Color) */}
              {layoutData.topWords.length > 0 && (
                <div style={{ display: "flex", gap: `${cfg.wordSpacing}px`, justifyContent: "center", flexWrap: "wrap", lineHeight: 1.1 }}>
                  {layoutData.topWords.map((w, idx) => (
                    <span
                      key={`top-${idx}`}
                      style={{
                        fontFamily: w.localStyles?.fontFamily || cfg.fontFamily,
                        fontWeight: cfg.isBold ? "700" : cfg.fontWeight,
                        fontStyle: cfg.isItalic ? "italic" : "normal",
                        fontSize: `${cfg.fontSize * 0.72}px`,
                        color: cfg.primaryColor, // STRICTLY PRIMARY COLOR FOR BASE WORDS
                        textShadow: shadowStyle,
                        WebkitTextStroke: strokeStyle,
                        letterSpacing: `${cfg.letterSpacing}px`,
                        opacity: cfg.emphasisMode === "spotlight" ? 0.85 : 1,
                      }}
                    >
                      {transformCase(w.word, cfg.textCase)}
                    </span>
                  ))}
                </div>
              )}

              {/* Middle Hero Splash Word (Emphasis Color) */}
              {layoutData.splashWord && (
                <div
                  style={{
                    fontFamily: cfg.emphasisFont || cfg.fontFamily,
                    fontWeight: cfg.emphasisFontWeight || "900",
                    fontStyle: cfg.isItalic ? "italic" : "normal",
                    fontSize: `${cfg.fontSize * cfg.emphasisScale}px`,
                    color: cfg.emphasisColor, // STRICTLY EMPHASIS COLOR FOR KEYWORD
                    textShadow: shadowStyle,
                    WebkitTextStroke: strokeStyle,
                    letterSpacing: `${cfg.letterSpacing}px`,
                    lineHeight: 1.05,
                    padding: "2px 8px",
                    transform: "scale(1.04)",
                    display: "inline-block",
                    whiteSpace: "nowrap",
                  }}
                >
                  {transformCase(layoutData.splashWord.word, cfg.emphasisTextCase === "none" ? cfg.textCase : cfg.emphasisTextCase)}
                </div>
              )}

              {/* Bottom Line (Base Words in Primary Color) */}
              {layoutData.bottomWords.length > 0 && (
                <div style={{ display: "flex", gap: `${cfg.wordSpacing}px`, justifyContent: "center", flexWrap: "wrap", lineHeight: 1.1 }}>
                  {layoutData.bottomWords.map((w, idx) => (
                    <span
                      key={`bot-${idx}`}
                      style={{
                        fontFamily: w.localStyles?.fontFamily || cfg.fontFamily,
                        fontWeight: cfg.isBold ? "700" : cfg.fontWeight,
                        fontStyle: cfg.isItalic ? "italic" : "normal",
                        fontSize: `${cfg.fontSize * 0.72}px`,
                        color: cfg.primaryColor, // STRICTLY PRIMARY COLOR FOR BASE WORDS
                        textShadow: shadowStyle,
                        WebkitTextStroke: strokeStyle,
                        letterSpacing: `${cfg.letterSpacing}px`,
                        opacity: cfg.emphasisMode === "spotlight" ? 0.85 : 1,
                      }}
                    >
                      {transformCase(w.word, cfg.textCase)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* ── 2. CENTER LAYOUT (Inline Subtitle Flow) ── */
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "baseline", columnGap: `${Math.max(10, cfg.wordSpacing * 2)}px`, rowGap: `${cfg.lineSpacing * 6}px`, width: "100%" }}>
              {layoutData.words.map((w, idx) => {
                const isHighlighted = w.isCurrentActive || w.isEmphasized;
                const wordColor = isHighlighted ? cfg.emphasisColor : cfg.primaryColor;
                const wordSize = isHighlighted ? `${cfg.fontSize * Math.min(cfg.emphasisScale, 1.35)}px` : `${cfg.fontSize}px`;

                return (
                  <span
                    key={idx}
                    style={{
                      fontFamily: isHighlighted ? (cfg.emphasisFont || cfg.fontFamily) : cfg.fontFamily,
                      fontWeight: isHighlighted ? (cfg.emphasisFontWeight || "900") : (cfg.isBold ? "700" : cfg.fontWeight),
                      fontStyle: cfg.isItalic ? "italic" : "normal",
                      fontSize: wordSize,
                      color: wordColor,
                      textShadow: shadowStyle,
                      WebkitTextStroke: strokeStyle,
                      letterSpacing: `${cfg.letterSpacing}px`,
                      opacity: !isHighlighted && cfg.emphasisMode === "spotlight" ? 0.7 : 1,
                      display: "inline-block",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {transformCase(w.word, isHighlighted && cfg.emphasisTextCase !== "none" ? cfg.emphasisTextCase : cfg.textCase)}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </AbsoluteFill>
  );
});