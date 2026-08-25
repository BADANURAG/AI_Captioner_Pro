import React, { useState, useRef, useCallback } from "react";
import { CaptionOverlay } from "./CaptionOverlay";
import { CanvasVideoHUD } from "./CanvasVideoHUD";
import { StyleConfig, CaptionLine } from "../../types";

export type PreviewQuality = "source" | "1080p" | "720p" | "480p";

interface VideoCanvasStageProps {
  videoUrl: string;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  activeLine: CaptionLine | null;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  config: StyleConfig;
  showGrid: boolean;
  aspectRatio: "9:16" | "16:9" | "1:1" | "4:5";
  quality: PreviewQuality;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onToggleGrid: () => void;
  onOpenTrimStudio: () => void;
  onQualityChange?: (q: PreviewQuality) => void;
  onMouseDownStage?: (e: React.MouseEvent) => void;
  stageRef?: React.RefObject<HTMLDivElement | null>;
  onTimeUpdate?: (time: number) => void;
  onLoadedMetadata?: (duration: number) => void;
  onEnded?: () => void;
}

export const VideoCanvasStage: React.FC<VideoCanvasStageProps> = ({
  videoUrl,
  videoRef,
  activeLine,
  currentTime,
  duration,
  isPlaying,
  config,
  showGrid,
  aspectRatio,
  quality,
  onTogglePlay,
  onSeek,
  onToggleGrid,
  onOpenTrimStudio,
  onMouseDownStage,
  stageRef,
  onTimeUpdate,
  onLoadedMetadata,
  onEnded,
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
  const resolvedVideoUrl = videoUrl.startsWith("/public/") ? videoUrl.replace("/public/", "/") : videoUrl;

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        backgroundColor: "#08080A",
        padding: "16px",
        boxSizing: "border-box",
        userSelect: "none",
        gap: "14px",
      }}
    >
      <div
        id="captik-video-viewport"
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
          transformOrigin: "center center",
        }}
      >
        {resolvedVideoUrl ? (
          <video
            ref={videoRef}
            src={resolvedVideoUrl}
            playsInline
            preload="auto"
            muted={false}
            onTimeUpdate={(e) => onTimeUpdate?.((e.target as HTMLVideoElement).currentTime)}
            onLoadedMetadata={(e) => onLoadedMetadata?.((e.target as HTMLVideoElement).duration)}
            onEnded={onEnded}
            style={{
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              filter: quality === "480p" ? "blur(1.5px)" : "none",
            }}
          />
        ) : (
          <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#71717A", fontSize: "12px", fontFamily: "monospace" }}>
            No video loaded
          </div>
        )}

        {/* Alignment Grid */}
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

        {/* Subtitle Overlay */}
        <CaptionOverlay
          activeLine={activeLine}
          currentTime={currentTime}
          config={config}
        />
      </div>

      {/* ── ON-CANVAS PLAYBACK CONTROL HUD ── */}
      <CanvasVideoHUD
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        showGrid={showGrid}
        onTogglePlay={onTogglePlay}
        onSeek={onSeek}
        onToggleGrid={onToggleGrid}
        onOpenTrimStudio={onOpenTrimStudio}
        videoElement={videoRef.current}
      />
    </div>
  );
};