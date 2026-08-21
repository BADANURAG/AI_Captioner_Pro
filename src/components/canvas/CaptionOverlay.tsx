import React from "react";
import { CaptionLine } from "../../types";
import { UniversalTemplateConfig, calculateCaptionLayout } from "../../services/subtitleEngine";

interface CaptionOverlayProps {
  activeLine: CaptionLine | null;
  currentTime: number;
  config: UniversalTemplateConfig;
}

export const CaptionOverlay: React.FC<CaptionOverlayProps> = ({
  activeLine,
  currentTime,
  config,
}) => {
  if (!activeLine || !activeLine.words || activeLine.words.length === 0) {
    return null;
  }

  const layoutData = calculateCaptionLayout(activeLine.words, currentTime, config);

  const transformCase = (str: string, targetCase: string) => {
    if (targetCase === "uppercase") return str.toUpperCase();
    if (targetCase === "lowercase") return str.toLowerCase();
    if (targetCase === "capitalize") {
      return str.replace(/\b\w/g, (c) => c.toUpperCase());
    }
    return str;
  };

  const shadowStyle = config.effects.dropShadow.enabled
    ? `${config.effects.dropShadow.x}px ${config.effects.dropShadow.y}px ${config.effects.dropShadow.blur}px ${config.effects.dropShadow.color}`
    : "none";

  const strokeStyle = config.effects.stroke.enabled
    ? `${config.effects.stroke.width}px ${config.effects.stroke.color}`
    : undefined;

  return (
    <div
      style={{
        position: "absolute",
        left: `${activeLine.customPosition?.x ?? config.positionX}%`,
        top: `${activeLine.customPosition?.y ?? config.positionY}%`,
        transform: "translate(-50%, -50%)",
        width: "fit-content",
        maxWidth: "92%",
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: config.textAlign,
        pointerEvents: "none",
        userSelect: "none",
        fontFamily: config.fontFamily,
        backgroundColor: config.effects.backgroundBox.enabled
          ? config.effects.backgroundBox.color
          : "transparent",
        padding: config.effects.backgroundBox.enabled
          ? `${config.effects.backgroundBox.paddingY}px ${config.effects.backgroundBox.paddingX}px`
          : "0",
        borderRadius: config.effects.backgroundBox.enabled
          ? `${config.effects.backgroundBox.radius}px`
          : "0",
        boxShadow: config.effects.backgroundBox.enabled && config.effects.backgroundBox.shadow
          ? "0 8px 24px rgba(0,0,0,0.6)"
          : "none",
        zIndex: config.behindSubject || activeLine.behindSubject ? 1 : 10,
      }}
    >
      {layoutData.isSplash ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", width: "100%" }}>
          {/* Top Line */}
          {layoutData.topWords.length > 0 && (
            <div style={{ display: "flex", gap: `${config.wordSpacing}px`, justifyContent: "center", flexWrap: "wrap", lineHeight: 1.1 }}>
              {layoutData.topWords.map((w, idx) => (
                <span
                  key={`top-${idx}`}
                  style={{
                    fontSize: `${config.fontSize * 0.72}px`,
                    fontWeight: config.isBold ? "700" : config.fontWeight,
                    fontStyle: config.isItalic ? "italic" : "normal",
                    color: config.primaryColor,
                    textShadow: shadowStyle,
                    WebkitTextStroke: strokeStyle,
                    letterSpacing: `${config.letterSpacing}px`,
                    opacity: config.emphasisMode === "spotlight" ? 0.85 : 1,
                  }}
                >
                  {transformCase(w.word || w.text || "", config.textCase)}
                </span>
              ))}
            </div>
          )}

          {/* Active Word */}
          {layoutData.splashWord && (
            <div
              style={{
                fontFamily: config.emphasisFont || config.fontFamily,
                fontWeight: config.emphasisFontWeight || "900",
                fontStyle: config.isItalic ? "italic" : "normal",
                fontSize: `${config.fontSize * config.emphasisScale}px`,
                color: config.emphasisColor,
                textShadow: shadowStyle,
                WebkitTextStroke: strokeStyle,
                letterSpacing: `${config.letterSpacing}px`,
                lineHeight: 1.05,
                padding: "2px 8px",
                transform: "scale(1.04)",
                display: "inline-block",
                whiteSpace: "nowrap",
              }}
            >
              {transformCase(
                layoutData.splashWord.word || layoutData.splashWord.text || "",
                config.emphasisTextCase === "none" ? config.textCase : config.emphasisTextCase
              )}
            </div>
          )}

          {/* Bottom Line */}
          {layoutData.bottomWords.length > 0 && (
            <div style={{ display: "flex", gap: `${config.wordSpacing}px`, justifyContent: "center", flexWrap: "wrap", lineHeight: 1.1 }}>
              {layoutData.bottomWords.map((w, idx) => (
                <span
                  key={`bot-${idx}`}
                  style={{
                    fontSize: `${config.fontSize * 0.72}px`,
                    fontWeight: config.isBold ? "700" : config.fontWeight,
                    fontStyle: config.isItalic ? "italic" : "normal",
                    color: config.primaryColor,
                    textShadow: shadowStyle,
                    WebkitTextStroke: strokeStyle,
                    letterSpacing: `${config.letterSpacing}px`,
                    opacity: config.emphasisMode === "spotlight" ? 0.85 : 1,
                  }}
                >
                  {transformCase(w.word || w.text || "", config.textCase)}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Center Layout */
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "baseline", columnGap: `${Math.max(10, config.wordSpacing * 2)}px`, rowGap: `${config.lineSpacing * 6}px`, width: "100%" }}>
          {layoutData.words.map((w, idx) => {
            const isHighlighted = w.isCurrentActive || w.isEmphasized;
            const wordColor = isHighlighted ? config.emphasisColor : config.primaryColor;
            const wordSize = isHighlighted ? `${config.fontSize * Math.min(config.emphasisScale, 1.35)}px` : `${config.fontSize}px`;

            return (
              <span
                key={idx}
                style={{
                  fontFamily: isHighlighted ? (config.emphasisFont || config.fontFamily) : config.fontFamily,
                  fontWeight: isHighlighted ? (config.emphasisFontWeight || "900") : (config.isBold ? "700" : config.fontWeight),
                  fontStyle: config.isItalic ? "italic" : "normal",
                  fontSize: wordSize,
                  color: wordColor,
                  textShadow: shadowStyle,
                  WebkitTextStroke: strokeStyle,
                  letterSpacing: `${config.letterSpacing}px`,
                  opacity: !isHighlighted && config.emphasisMode === "spotlight" ? 0.7 : 1,
                  transition: "color 0.05s ease-out, transform 0.05s ease-out",
                  display: "inline-block",
                  whiteSpace: "nowrap",
                }}
              >
                {transformCase(
                  w.word || w.text || "",
                  isHighlighted && config.emphasisTextCase !== "none" ? config.emphasisTextCase : config.textCase
                )}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};