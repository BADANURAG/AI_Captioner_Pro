import React from "react";
import { CaptionLine, StyleConfig } from "../../types";

interface CaptionOverlayProps {
  activeLine: CaptionLine | null;
  currentTime: number;
  config: StyleConfig;
}

export const CaptionOverlay: React.FC<CaptionOverlayProps> = ({
  activeLine,
  config,
}) => {
  if (!activeLine || !activeLine.words || !Array.isArray(activeLine.words) || activeLine.words.length === 0) {
    return null;
  }

  const words = activeLine.words || [];
  const primaryColor = config?.primaryColor || config?.textColor || "#FFFFFF";
  const emphasisColor = config?.emphasisColor || "#FACC15";
  const emphasisScale = config?.emphasisScale || 1.35;
  const baseFontSize = config?.fontSize || 32;
  const fontFamily = config?.fontFamily || "Inter, sans-serif";
  const emphasisFont = config?.emphasisFont || config?.emphasisFontFamily || fontFamily;

  const transformCase = (str: string) => {
    if (!str) return "";
    if (config?.textCase === "uppercase") return str.toUpperCase();
    if (config?.textCase === "lowercase") return str.toLowerCase();
    if (config?.textCase === "capitalize") return str.replace(/\b\w/g, (c) => c.toUpperCase());
    return str;
  };

  const shadowCss = config?.hasDropShadow
    ? `${config.dropShadowX ?? 0}px ${config.dropShadowY ?? 4}px ${config.dropShadowBlur ?? 12}px ${config.dropShadowColor || "rgba(0,0,0,0.85)"}`
    : "none";

  const strokeStyle = config?.hasTextStroke
    ? `${config.strokeWidth ?? 1}px ${config.strokeColor || "#000"}`
    : undefined;

  // STRICT EMPHASIS: Only find user-selected keywords
  const emphasizedIndices = words
    .map((w, idx) => (w.isEmphasized ? idx : -1))
    .filter((idx) => idx !== -1);

  const hasEmphasis = emphasizedIndices.length > 0;
  const firstEmphIdx = hasEmphasis ? emphasizedIndices[0] : -1;
  const isSplash = (config?.layoutMode || config?.layout) === "splash";

  return (
    <div
      style={{
        position: "absolute",
        left: `${activeLine.customPosition?.x ?? config.positionX ?? 50}%`,
        top: `${activeLine.customPosition?.y ?? config.positionY ?? 76}%`,
        transform: "translate(-50%, -50%)",
        width: "fit-content",
        maxWidth: "92%",
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: config.textAlign || "center",
        pointerEvents: "none",
        userSelect: "none",
        fontFamily,
        backgroundColor: config.hasBackground ? config.backgroundColor : "transparent",
        padding: config.hasBackground ? `${config.backgroundHeightPad ?? 10}px ${config.backgroundWidthPad ?? 20}px` : "0",
        borderRadius: config.hasBackground ? `${config.borderRadius ?? 16}px` : "0",
        zIndex: config.behindSubject || activeLine.behindSubject ? 1 : 10,
      }}
    >
      {/* ── 1. SPLASH TIERED LAYOUT ── */}
      {isSplash && hasEmphasis ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", width: "100%" }}>
          {/* Top Context Line (Normal Words in Primary Color) */}
          {firstEmphIdx > 0 && (
            <span
              style={{
                fontSize: `${baseFontSize * 0.68}px`,
                fontWeight: config?.fontWeight || "600",
                color: primaryColor,
                textShadow: shadowCss,
                WebkitTextStroke: strokeStyle,
                letterSpacing: `${config?.letterSpacing ?? 0}px`,
                opacity: config?.emphasisMode === "spotlight" ? 0.85 : 1,
              }}
            >
              {transformCase(words.slice(0, firstEmphIdx).map((w) => w.word || w.text || "").join(" "))}
            </span>
          )}

          {/* Middle Keyword Line (STANDOUT EMPHASIS WORD e.g. "PROCESS") */}
          <span
            style={{
              fontFamily: emphasisFont,
              fontSize: `${baseFontSize * emphasisScale}px`,
              fontWeight: config?.emphasisFontWeight || "900",
              color: emphasisColor,
              textShadow: shadowCss,
              WebkitTextStroke: strokeStyle,
              letterSpacing: `${config?.letterSpacing ?? 0}px`,
              lineHeight: 1.05,
              padding: "2px 8px",
              transform: "scale(1.04)",
              display: "inline-block",
              whiteSpace: "nowrap",
            }}
          >
            {transformCase(words[firstEmphIdx].word || words[firstEmphIdx].text || "")}
          </span>

          {/* Bottom Context Line (Normal Words in Primary Color) */}
          {firstEmphIdx < words.length - 1 && (
            <span
              style={{
                fontSize: `${baseFontSize * 0.68}px`,
                fontWeight: config?.fontWeight || "600",
                color: primaryColor,
                textShadow: shadowCss,
                WebkitTextStroke: strokeStyle,
                letterSpacing: `${config?.letterSpacing ?? 0}px`,
                opacity: config?.emphasisMode === "spotlight" ? 0.85 : 1,
              }}
            >
              {transformCase(words.slice(firstEmphIdx + 1).map((w) => w.word || w.text || "").join(" "))}
            </span>
          )}
        </div>
      ) : (
        /* ── 2. CENTER / INLINE LAYOUT ── */
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "baseline", columnGap: `${Math.max(10, (config?.wordSpacing ?? 6) * 2)}px`, rowGap: `${(config?.lineSpacing ?? 1) * 6}px`, width: "100%" }}>
          {words.map((word, idx) => {
            const isEmph = Boolean(word.isEmphasized);
            const wordColor = isEmph ? emphasisColor : primaryColor;
            const wordFont = isEmph ? emphasisFont : fontFamily;
            const wordSize = isEmph ? `${baseFontSize * emphasisScale}px` : `${baseFontSize}px`;

            return (
              <span
                key={word.id || `w-${idx}`}
                style={{
                  fontFamily: wordFont,
                  color: wordColor,
                  fontSize: wordSize,
                  fontWeight: isEmph ? (config?.emphasisFontWeight || "900") : (config?.fontWeight || "600"),
                  textShadow: shadowCss,
                  WebkitTextStroke: strokeStyle,
                  letterSpacing: `${config?.letterSpacing ?? 0}px`,
                  opacity: !isEmph && config?.emphasisMode === "spotlight" ? 0.7 : 1,
                  display: "inline-block",
                  whiteSpace: "nowrap",
                }}
              >
                {transformCase(word.word || word.text || "")}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};