import React, { useState, useRef, useCallback } from "react";
import { CaptionOverlay } from "./CaptionOverlay";
import { UniversalTemplateConfig } from "../../services/subtitleEngine";
import { CaptionLine } from "../../types";

export type PreviewQuality = "source" | "1080p" | "720p" | "480p";

interface VideoCanvasStageProps {
  videoUrl: string;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  activeLine: CaptionLine | null;
  currentTime: number;
  config: UniversalTemplateConfig;
  showGrid: boolean;
  aspectRatio: "9:16" | "16:9" | "1:1" | "4:5";
  quality: PreviewQuality;
  onQualityChange: (q: PreviewQuality) => void;
  onMouseDownStage?: (e: React.MouseEvent) => void;
  stageRef?: React.RefObject<HTMLDivElement | null>;
}

export const VideoCanvasStage: React.FC<VideoCanvasStageProps> = ({
  videoUrl,
  videoRef,
  activeLine,
  currentTime,
  config,
  showGrid,
  aspectRatio,
  quality,
  onQualityChange,
  onMouseDownStage,
  stageRef,
}) => {
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.08 : 0.08;
    setZoomLevel((prev) => Math.max(0.25, Math.min(4.0, Number((prev + delta).toFixed(2)))));
  }, []);

  const getAspectDimensions = () => {
    switch (aspectRatio) {
      case "16:9":
        return { width: "530px", height: "298px" };
      case "1:1":
        return { width: "350px", height: "350px" };
      case "4:5":
        return { width: "340px", height: "425px" };
      case "9:16":
      default:
        return { width: "300px", height: "533px" };
    }
  };

  const dims = getAspectDimensions();

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        backgroundColor: "#08080A",
        padding: "16px",
        boxSizing: "border-box",
      }}
    >
      <div
        ref={stageRef}
        onMouseDown={onMouseDownStage}
        style={{
          position: "relative",
          width: dims.width,
          height: dims.height,
          borderRadius: "10px",
          overflow: "hidden",
          backgroundColor: "#000000",
          boxShadow: "0 25px 60px rgba(0,0,0,0.85)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          transform: `scale(${zoomLevel})`,
          transition: "transform 0.05s ease-out",
          transformOrigin: "center center",
        }}
      >
        <video
          ref={videoRef}
          src={videoUrl}
          playsInline
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            pointerEvents: "none",
            filter: quality === "480p" ? "blur(1.5px)" : "none",
          }}
        />

        {showGrid && (
          <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 30 }}>
            <div style={{ position: "absolute", left: "33.33%", top: 0, bottom: 0, width: "1px", backgroundColor: "rgba(6,182,212,0.5)", boxShadow: "0 0 4px rgba(6,182,212,0.6)" }} />
            <div style={{ position: "absolute", right: "33.33%", top: 0, bottom: 0, width: "1px", backgroundColor: "rgba(6,182,212,0.5)", boxShadow: "0 0 4px rgba(6,182,212,0.6)" }} />
            <div style={{ position: "absolute", top: "33.33%", left: 0, right: 0, height: "1px", backgroundColor: "rgba(6,182,212,0.5)", boxShadow: "0 0 4px rgba(6,182,212,0.6)" }} />
            <div style={{ position: "absolute", bottom: "33.33%", left: 0, right: 0, height: "1px", backgroundColor: "rgba(6,182,212,0.5)", boxShadow: "0 0 4px rgba(6,182,212,0.6)" }} />
            <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: "1.5px", backgroundColor: "rgba(245,158,11,0.7)" }} />
            <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: "1.5px", backgroundColor: "rgba(245,158,11,0.7)" }} />
            <div style={{ position: "absolute", inset: "10%", border: "1px dashed rgba(6,182,212,0.4)", borderRadius: "4px" }} />
          </div>
        )}

        <CaptionOverlay
          activeLine={activeLine}
          currentTime={currentTime}
          config={config}
        />
      </div>

      <div
        style={{
          position: "absolute",
          bottom: "12px",
          left: "16px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          backgroundColor: "rgba(18, 19, 22, 0.9)",
          backdropFilter: "blur(8px)",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          padding: "4px 10px",
          borderRadius: "6px",
          fontSize: "11px",
          color: "#A1A1AA",
          zIndex: 40,
        }}
      >
        <span>Zoom: {Math.round(zoomLevel * 100)}%</span>
        <button onClick={() => setZoomLevel(1)} style={{ background: "transparent", border: "none", color: "#F59E0B", fontFamily: "monospace", cursor: "pointer", fontWeight: "700" }}>Reset</button>
        <div style={{ width: "1px", height: "12px", backgroundColor: "#3F3F46" }} />
        <select value={quality} onChange={(e) => onQualityChange(e.target.value as PreviewQuality)} style={{ background: "transparent", border: "none", color: "#FFF", fontFamily: "monospace", outline: "none", cursor: "pointer", fontSize: "11px" }}>
          <option value="source" style={{ background: "#141517" }}>Source (Native)</option>
          <option value="1080p" style={{ background: "#141517" }}>1080p</option>
          <option value="720p" style={{ background: "#141517" }}>720p</option>
          <option value="480p" style={{ background: "#141517" }}>480p Potato</option>
        </select>
      </div>
    </div>
  );
};