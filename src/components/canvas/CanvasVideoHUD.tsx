import React, { useState } from "react";

interface CanvasVideoHUDProps {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  showGrid: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onToggleGrid: () => void;
  onOpenTrimStudio: () => void;
  videoElement: HTMLVideoElement | null;
}

export const CanvasVideoHUD: React.FC<CanvasVideoHUDProps> = ({
  isPlaying,
  currentTime,
  duration,
  showGrid,
  onTogglePlay,
  onSeek,
  onToggleGrid,
  onOpenTrimStudio,
  videoElement,
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);

  const toggleMute = () => {
    if (!videoElement) return;
    videoElement.muted = !videoElement.muted;
    setIsMuted(videoElement.muted);
  };

  const changeSpeed = (speed: number) => {
    if (!videoElement) return;
    videoElement.playbackRate = speed;
    setPlaybackRate(speed);
  };

  const stepFrame = (frames: number) => {
    const frameTime = 1 / 30;
    onSeek(Math.max(0, Math.min(duration, currentTime + frames * frameTime)));
  };

  const toggleFullscreen = () => {
    const stage = document.getElementById("captik-video-viewport");
    if (!stage) return;
    if (!document.fullscreenElement) {
      stage.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 100);
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}.${ms.toString().padStart(2, "0")}`;
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "6px",
        backgroundColor: "rgba(18, 19, 22, 0.95)",
        backdropFilter: "blur(10px)",
        border: "1px solid rgba(255, 255, 255, 0.12)",
        padding: "6px 14px",
        borderRadius: "12px",
        boxShadow: "0 16px 36px rgba(0,0,0,0.8)",
        zIndex: 40,
        fontSize: "11px",
        userSelect: "none",
        color: "#F4F4F5",
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* ── ROW 1: TRANSPORT CONTROLS ── */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        {/* Frame Step Back */}
        <button
          onClick={() => stepFrame(-1)}
          style={{ background: "#1C1D21", border: "none", color: "#A1A1AA", padding: "4px 6px", borderRadius: "4px", cursor: "pointer", fontSize: "10px" }}
          title="Previous Frame (-1F)"
        >
          ⏮ 1F
        </button>

        {/* Skip Back 5s */}
        <button
          onClick={() => onSeek(Math.max(0, currentTime - 5))}
          style={{ background: "#1C1D21", border: "none", color: "#A1A1AA", padding: "4px 6px", borderRadius: "4px", cursor: "pointer", fontSize: "10px" }}
          title="Skip Back 5s"
        >
          ↺ 5s
        </button>

        {/* PRIMARY PLAY / PAUSE BUTTON */}
        <button
          onClick={onTogglePlay}
          style={{
            width: "34px",
            height: "34px",
            borderRadius: "50%",
            backgroundColor: "#F59E0B",
            color: "#000",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: "900",
            cursor: "pointer",
            boxShadow: "0 0 14px rgba(245, 158, 11, 0.5)",
          }}
          title="Play / Pause (Spacebar)"
        >
          {isPlaying ? "❚❚" : "▶"}
        </button>

        {/* Skip Forward 5s */}
        <button
          onClick={() => onSeek(Math.min(duration, currentTime + 5))}
          style={{ background: "#1C1D21", border: "none", color: "#A1A1AA", padding: "4px 6px", borderRadius: "4px", cursor: "pointer", fontSize: "10px" }}
          title="Skip Forward 5s"
        >
          5s ↻
        </button>

        {/* Frame Step Forward */}
        <button
          onClick={() => stepFrame(1)}
          style={{ background: "#1C1D21", border: "none", color: "#A1A1AA", padding: "4px 6px", borderRadius: "4px", cursor: "pointer", fontSize: "10px" }}
          title="Next Frame (+1F)"
        >
          1F ⏭
        </button>

        <div style={{ width: "1px", height: "14px", backgroundColor: "#2E3038", margin: "0 4px" }} />

        {/* Precise Timecode Readout */}
        <div style={{ fontFamily: "monospace", fontSize: "11px", fontWeight: "700" }}>
          <span style={{ color: "#F59E0B" }}>{formatTime(currentTime)}</span>
          <span style={{ color: "#52525B", margin: "0 4px" }}>/</span>
          <span style={{ color: "#A1A1AA" }}>{formatTime(duration)}</span>
        </div>
      </div>

      {/* ── ROW 2: AUDIO, SPEED, GRID, TRIMMER & FULLSCREEN ── */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px", paddingTop: "4px", borderTop: "1px solid rgba(255, 255, 255, 0.06)", width: "100%", justifyContent: "space-between", color: "#A1A1AA" }}>
        <button onClick={toggleMute} style={{ background: "transparent", border: "none", color: isMuted ? "#EF4444" : "#A1A1AA", cursor: "pointer", fontSize: "10px" }}>
          {isMuted ? "🔇 Muted" : "🔊 Audio"}
        </button>

        {/* Speed Selector */}
        <div style={{ display: "flex", alignItems: "center", gap: "3px", fontFamily: "monospace", fontSize: "10px" }}>
          {[0.5, 1.0, 1.5, 2.0].map((rate) => (
            <button
              key={rate}
              onClick={() => changeSpeed(rate)}
              style={{
                padding: "2px 5px",
                borderRadius: "3px",
                border: "none",
                background: playbackRate === rate ? "#F59E0B" : "transparent",
                color: playbackRate === rate ? "#000" : "#A1A1AA",
                fontWeight: "700",
                cursor: "pointer",
              }}
            >
              {rate}x
            </button>
          ))}
        </div>

        {/* Grid Toggle */}
        <button
          onClick={onToggleGrid}
          style={{
            padding: "2px 6px",
            borderRadius: "4px",
            border: showGrid ? "1px solid #06B6D4" : "1px solid rgba(255,255,255,0.08)",
            background: showGrid ? "rgba(6, 182, 212, 0.2)" : "#1C1D21",
            color: showGrid ? "#06B6D4" : "#A1A1AA",
            fontSize: "10px",
            fontWeight: "700",
            cursor: "pointer",
          }}
        >
          ⌗ Grid
        </button>

        {/* Trim Studio Button */}
        <button
          onClick={onOpenTrimStudio}
          style={{
            padding: "2px 8px",
            borderRadius: "4px",
            border: "1px solid rgba(245, 158, 11, 0.4)",
            background: "#1C1D21",
            color: "#F59E0B",
            fontSize: "10px",
            fontWeight: "800",
            cursor: "pointer",
          }}
          title="Open Dedicated Video Trim & Split Studio"
        >
          ✂ Trim Studio
        </button>

        <button onClick={toggleFullscreen} style={{ background: "transparent", border: "none", color: "#A1A1AA", cursor: "pointer", fontSize: "10px" }}>
          ⛶ Fullscreen
        </button>
      </div>
    </div>
  );
};