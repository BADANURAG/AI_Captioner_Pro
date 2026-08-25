import React, { useRef, useState, useCallback, useMemo, useEffect } from "react";
import { useTimelineDrag } from "../../hooks/useTimelineDrag";
import { buildSnapTargets } from "../../services/snapEngine";
import { CaptionLine, WordItem, VideoClipSegment } from "../../types";

interface TimelineProps {
  lines: CaptionLine[];
  transcript: WordItem[];
  videoClips?: VideoClipSegment[];
  peaks: Float32Array | null;
  playheadTime: number;
  totalDuration: number;
  pixelsPerSecond: number;
  viewMode: "LINE" | "WORD";
  snappingEnabled: boolean;
  isLightMode?: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  isPlaying?: boolean;
  playheadRef?: React.RefObject<HTMLDivElement | null>;
  timecodeRef?: React.RefObject<HTMLSpanElement | null>;
  onTogglePlay?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onDeleteSelected?: () => void;
  onToggleSnapping: () => void;
  onToggleTrackMode?: (mode: "LINE" | "WORD") => void;
  onSeek: (time: number) => void;
  onSelectCaption: (id: string) => void;
  onUpdateCaptionTiming: (id: string, start: number, end: number) => void;
  onZoomChange?: (newPps: number) => void;
  onOpenShiftModal?: () => void;
  onSplitAtPlayhead?: () => void;
  onAddLineAtPlayhead?: () => void;
}

export const Timeline: React.FC<TimelineProps> = ({
  lines = [],
  videoClips = [],
  peaks,
  playheadTime = 0,
  totalDuration = 10,
  pixelsPerSecond = 50,
  viewMode = "LINE",
  snappingEnabled = true,
  isLightMode = false,
  canUndo = false,
  canRedo = false,
  isPlaying = false,
  playheadRef,
  timecodeRef,
  onTogglePlay,
  onUndo,
  onRedo,
  onDeleteSelected,
  onToggleSnapping,
  onToggleTrackMode,
  onSeek,
  onSelectCaption,
  onUpdateCaptionTiming,
  onZoomChange,
  onOpenShiftModal,
  onSplitAtPlayhead,
  onAddLineAtPlayhead,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const waveformCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isScrubbing, setIsScrubbing] = useState<boolean>(false);

  const safeDuration = Math.max(1, isNaN(totalDuration) ? 10 : totalDuration);
  const safePps = Math.max(15, isNaN(pixelsPerSecond) ? 50 : pixelsPerSecond);

  // ── 1. PLAYHEAD-ANCHORED ZOOM HELPER ──
  const performAnchorZoom = useCallback(
    (newPps: number) => {
      const container = scrollContainerRef.current;
      const clampedPps = Math.max(15, Math.min(350, Math.round(newPps)));

      if (!container) {
        onZoomChange?.(clampedPps);
        return;
      }

      const playheadPxOld = playheadTime * safePps;
      const offsetFromLeft = playheadPxOld - container.scrollLeft;

      onZoomChange?.(clampedPps);

      requestAnimationFrame(() => {
        const playheadPxNew = playheadTime * clampedPps;
        container.scrollLeft = Math.max(0, playheadPxNew - offsetFromLeft);
      });
    },
    [playheadTime, safePps, onZoomChange]
  );

  // ── 2. NATIVE NON-PASSIVE ALT+WHEEL ZOOM ──
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        const zoomMultiplier = e.deltaY < 0 ? 1.15 : 0.87;
        const targetPps = safePps * zoomMultiplier;
        performAnchorZoom(targetPps);
      } else {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          container.scrollLeft += e.deltaY;
        }
      }
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => container.removeEventListener("wheel", handleWheel);
  }, [safePps, performAnchorZoom]);

  // ── 3. STATIC WAVEFORM CANVAS DRAWING ──
  useEffect(() => {
    const canvas = waveformCanvasRef.current;
    if (!canvas || !peaks) return;

    const totalWidthPx = Math.max(1000, safeDuration * safePps);
    canvas.width = totalWidthPx;
    canvas.height = 36;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = isLightMode ? "#D97706" : "#F59E0B";

    const barWidth = 2;
    const barGap = 1.5;
    const stepPx = barWidth + barGap;
    const totalBars = Math.floor(totalWidthPx / stepPx);
    const sampleStep = peaks.length / totalBars;

    for (let i = 0; i < totalBars; i++) {
      const idx = Math.floor(i * sampleStep);
      const amp = peaks[idx] || 0;
      const barHeight = Math.max(3, amp * 30);
      const x = i * stepPx;
      const y = (36 - barHeight) / 2;

      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barHeight, 1);
      ctx.fill();
    }
  }, [peaks, safeDuration, safePps, isLightMode]);

  // ── 4. CAPTION DRAGGING & SNAPPING ──
  const {
    dragState,
    startDrag,
    onPointerMove: onCaptionPointerMove,
    onPointerUp: onCaptionPointerUp,
  } = useTimelineDrag({
    pixelsPerSecond: safePps,
    maxDuration: safeDuration,
    snappingEnabled,
    onCommit: onUpdateCaptionTiming,
  });

  const snapTargets = useMemo(
    () => buildSnapTargets(lines || [], dragState?.activeId || null, playheadTime),
    [lines, dragState?.activeId, playheadTime]
  );

  const calculateTimeFromPointer = useCallback(
    (clientX: number): number => {
      if (!scrollContainerRef.current) return 0;
      const rect = scrollContainerRef.current.getBoundingClientRect();
      const scrollLeft = scrollContainerRef.current.scrollLeft;
      const offsetX = clientX - rect.left + scrollLeft;
      const rawTime = offsetX / safePps;
      return Math.max(0, Math.min(safeDuration, rawTime));
    },
    [safePps, safeDuration]
  );

  // ── 5. GLOBAL PLAYHEAD SCRUBBING ──
  const handleTimelinePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();

      setIsScrubbing(true);
      const targetTime = calculateTimeFromPointer(e.clientX);
      onSeek(targetTime);

      const handlePointerMove = (ev: PointerEvent) => {
        const time = calculateTimeFromPointer(ev.clientX);
        onSeek(time);
      };

      const handlePointerUp = () => {
        setIsScrubbing(false);
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", handlePointerUp);
      };

      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", handlePointerUp);
    },
    [calculateTimeFromPointer, onSeek]
  );

  const timelineWidthPx = Math.max(1000, safeDuration * safePps);

  const timeMarkers = useMemo(() => {
    const markers: { time: number; label: string }[] = [];
    const step = safePps < 40 ? 5 : safePps < 80 ? 2 : 1;
    for (let t = 0; t <= safeDuration; t += step) {
      const mins = Math.floor(t / 60);
      const secs = Math.floor(t % 60);
      markers.push({
        time: t,
        label: `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`,
      });
    }
    return markers;
  }, [safeDuration, safePps]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        userSelect: "none",
        backgroundColor: "var(--bg-app)",
        borderTop: "1px solid var(--border-subtle)",
      }}
    >
      {/* ── 1. SINGLE-ROW STREAMLINED TOOLBAR ── */}
      <div
        style={{
          height: "38px",
          backgroundColor: "var(--bg-panel)",
          borderBottom: "1px solid var(--border-subtle)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 14px",
          fontSize: "11px",
        }}
      >
        {/* Left: Transport & History */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <button onClick={() => onSeek(Math.max(0, playheadTime - 5))} style={{ background: "var(--bg-surface)", border: "1px solid var(--border-default)", color: "var(--text-secondary)", padding: "3px 6px", borderRadius: "4px", cursor: "pointer", fontSize: "10px" }} title="Skip Back 5s">
            -5s
          </button>
          <button
            onClick={onTogglePlay}
            style={{
              width: "28px",
              height: "28px",
              borderRadius: "50%",
              backgroundColor: "var(--accent-amber)",
              color: "#000",
              border: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: "900",
              cursor: "pointer",
            }}
            title="Play / Pause (Spacebar)"
          >
            {isPlaying ? "❚❚" : "▶"}
          </button>
          <button onClick={() => onSeek(Math.min(safeDuration, playheadTime + 5))} style={{ background: "var(--bg-surface)", border: "1px solid var(--border-default)", color: "var(--text-secondary)", padding: "3px 6px", borderRadius: "4px", cursor: "pointer", fontSize: "10px" }} title="Skip Forward 5s">
            +5s
          </button>

          <div style={{ width: "1px", height: "14px", backgroundColor: "var(--border-default)", margin: "0 4px" }} />

          <button onClick={onUndo} disabled={!canUndo} style={{ background: "transparent", border: "none", color: canUndo ? "var(--text-primary)" : "var(--text-muted)", cursor: "pointer", fontSize: "12px" }} title="Undo (Ctrl+Z)">↺</button>
          <button onClick={onRedo} disabled={!canRedo} style={{ background: "transparent", border: "none", color: canRedo ? "var(--text-primary)" : "var(--text-muted)", cursor: "pointer", fontSize: "12px" }} title="Redo (Ctrl+Shift+Z)">↻</button>
          <button onClick={onDeleteSelected} style={{ background: "transparent", border: "none", color: "#EF4444", cursor: "pointer", fontSize: "12px" }} title="Delete Selected">✕</button>
        </div>

        {/* Center: Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div style={{ display: "flex", background: "var(--bg-app)", padding: "2px", borderRadius: "4px", border: "1px solid var(--border-default)" }}>
            <button onClick={() => onToggleTrackMode?.("WORD")} style={{ background: viewMode === "WORD" ? "var(--bg-surface)" : "transparent", color: viewMode === "WORD" ? "var(--accent-amber)" : "var(--text-muted)", border: "none", padding: "2px 6px", borderRadius: "3px", fontSize: "9px", fontWeight: "700" }}>WORD</button>
            <button onClick={() => onToggleTrackMode?.("LINE")} style={{ background: viewMode === "LINE" ? "var(--bg-surface)" : "transparent", color: viewMode === "LINE" ? "var(--accent-amber)" : "var(--text-muted)", border: "none", padding: "2px 6px", borderRadius: "3px", fontSize: "9px", fontWeight: "700" }}>LINE</button>
          </div>

          <button onClick={onAddLineAtPlayhead} style={{ background: "var(--bg-surface)", border: "1px solid var(--border-default)", color: "var(--text-primary)", padding: "3px 8px", borderRadius: "4px", fontSize: "10px", fontWeight: "700", cursor: "pointer" }}>
            + Line
          </button>

          <button onClick={onSplitAtPlayhead} style={{ background: "var(--bg-surface)", border: "1px solid var(--border-default)", color: "var(--accent-amber)", padding: "3px 8px", borderRadius: "4px", fontSize: "10px", fontWeight: "800", cursor: "pointer" }}>
            ✂ Split
          </button>

          <button
            onClick={onToggleSnapping}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              padding: "2px 8px",
              borderRadius: "4px",
              fontSize: "10px",
              fontWeight: "700",
              border: snappingEnabled ? "1px solid rgba(245, 158, 11, 0.4)" : "1px solid var(--border-default)",
              background: snappingEnabled ? "rgba(245, 158, 11, 0.12)" : "var(--bg-surface)",
              color: snappingEnabled ? "var(--accent-amber)" : "var(--text-muted)",
              cursor: "pointer",
            }}
          >
            🧲 Snap {snappingEnabled ? "ON" : "OFF"}
          </button>

          <button onClick={onOpenShiftModal} style={{ background: "var(--bg-surface)", border: "1px solid var(--border-default)", color: "var(--accent-amber)", padding: "3px 8px", borderRadius: "4px", fontSize: "10px", fontWeight: "700", cursor: "pointer" }}>
            ⏱ Shift ±50ms
          </button>
        </div>

        {/* Right: Hardware Timecode & Zoom */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div style={{ fontFamily: "monospace", fontSize: "11px", color: "var(--text-primary)", fontWeight: "700" }}>
            <span ref={timecodeRef} style={{ color: "var(--accent-amber)" }}>00:00.00</span>
            <span style={{ color: "var(--text-muted)", margin: "0 4px" }}>/</span>
            <span style={{ color: "var(--text-secondary)" }}>{formatTimecode(safeDuration)}</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "2px" }}>
            <button onClick={() => performAnchorZoom(safePps - 15)} style={{ padding: "2px 6px", background: "var(--bg-surface)", border: "1px solid var(--border-default)", borderRadius: "4px", color: "var(--text-secondary)", cursor: "pointer", fontSize: "10px" }}>-</button>
            <span style={{ fontSize: "10px", color: "var(--text-muted)", minWidth: "32px", textAlign: "center" }}>{Math.round((safePps / 50) * 100)}%</span>
            <button onClick={() => performAnchorZoom(safePps + 15)} style={{ padding: "2px 6px", background: "var(--bg-surface)", border: "1px solid var(--border-default)", borderRadius: "4px", color: "var(--text-secondary)", cursor: "pointer", fontSize: "10px" }}>+</button>
          </div>
        </div>
      </div>

      {/* ── 2. SCROLLABLE MULTI-TRACK CANVAS ── */}
      <div
        ref={scrollContainerRef}
        style={{
          position: "relative",
          flex: 1,
          overflowX: "auto",
          overflowY: "hidden",
          backgroundColor: "var(--bg-app)",
        }}
        onPointerMove={dragState ? onCaptionPointerMove : undefined}
        onPointerUp={dragState ? onCaptionPointerUp : undefined}
      >
        <div style={{ width: `${timelineWidthPx}px`, height: "100%", position: "relative" }}>
          
          {/* Time Ruler */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: "22px",
              backgroundColor: "var(--bg-surface)",
              borderBottom: "1px solid var(--border-subtle)",
              cursor: "ew-resize",
              zIndex: 30,
            }}
            onPointerDown={handleTimelinePointerDown}
          >
            {timeMarkers.map((m) => (
              <div
                key={m.time}
                style={{
                  position: "absolute",
                  left: `${m.time * safePps}px`,
                  top: 0,
                  bottom: 0,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "flex-end",
                  pointerEvents: "none",
                  borderLeft: "1px solid var(--border-subtle)",
                  paddingLeft: "3px",
                }}
              >
                <span style={{ fontSize: "8px", fontFamily: "monospace", color: "var(--text-muted)", marginBottom: "2px" }}>
                  {m.label}
                </span>
              </div>
            ))}
          </div>

          {/* Track Background Seeker */}
          <div style={{ position: "absolute", top: "22px", bottom: 0, left: 0, right: 0, cursor: "pointer", zIndex: 0 }} onPointerDown={handleTimelinePointerDown} />

          {/* Cyan Snap Line */}
          {dragState?.snapLineTime !== null && dragState?.snapLineTime !== undefined && (
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: `${dragState.snapLineTime * safePps}px`,
                width: "2px",
                backgroundColor: "#06B6D4",
                boxShadow: "0 0 8px rgba(6, 182, 212, 0.9)",
                zIndex: 40,
                pointerEvents: "none",
              }}
            >
              <div style={{ position: "absolute", top: "24px", left: "-22px", backgroundColor: "#06B6D4", color: "#000", fontSize: "8px", fontWeight: "800", padding: "1px 4px", borderRadius: "2px", fontFamily: "monospace" }}>
                {dragState.snapLineTime.toFixed(2)}s
              </div>
            </div>
          )}

          {/* TRACK 1: CAPTIONS TRACK */}
          <div style={{ position: "absolute", top: "26px", left: 0, right: 0, height: "34px", pointerEvents: "none", zIndex: 20 }}>
            {(lines || []).map((item, lineIndex) => {
              if (!item) return null;
              const isDragging = dragState?.activeId === item.id;
              const start = isDragging ? dragState.currentStart : (item.start ?? 0);
              const end = isDragging ? dragState.currentEnd : (item.end ?? 1);
              const leftPx = start * safePps;
              const widthPx = Math.max(16, (end - start) * safePps);
              const textSnippet = Array.isArray(item.words) ? item.words.map((w) => w?.word || w?.text || "").join(" ") : "";

              return (
                <div
                  key={item.id || `line-${lineIndex}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectCaption(item.id);
                  }}
                  style={{
                    position: "absolute",
                    left: `${leftPx}px`,
                    width: `${widthPx}px`,
                    height: "28px",
                    top: "3px",
                    borderRadius: "4px",
                    border: isDragging ? "1px solid var(--accent-amber)" : "1px solid var(--border-default)",
                    background: isDragging ? "rgba(245, 158, 11, 0.25)" : "var(--bg-panel)",
                    color: "var(--text-primary)",
                    fontSize: "9px",
                    fontWeight: "700",
                    display: "flex",
                    alignItems: "center",
                    padding: "0 8px",
                    cursor: isDragging ? "grabbing" : "grab",
                    pointerEvents: "auto",
                    boxShadow: isDragging ? "0 4px 12px rgba(0,0,0,0.5)" : "none",
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    startDrag(e, item.id || `line-${lineIndex}`, "move", start, end, snapTargets);
                  }}
                >
                  <div
                    style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "8px", cursor: "ew-resize", display: "flex", alignItems: "center", justifyContent: "center" }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      startDrag(e, item.id || `line-${lineIndex}`, "trim-start", start, end, snapTargets);
                    }}
                  >
                    <div style={{ width: "2px", height: "14px", backgroundColor: "rgba(255, 255, 255, 0.3)" }} />
                  </div>

                  <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", width: "100%", pointerEvents: "none" }}>
                    {textSnippet}
                  </div>

                  <div
                    style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: "8px", cursor: "ew-resize", display: "flex", alignItems: "center", justifyContent: "center" }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      startDrag(e, item.id || `line-${lineIndex}`, "trim-end", start, end, snapTargets);
                    }}
                  >
                    <div style={{ width: "2px", height: "14px", backgroundColor: "rgba(255, 255, 255, 0.3)" }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* TRACK 2: NLE VIDEO CLIP TRACK WITH THUMBNAILS */}
          <div style={{ position: "absolute", top: "62px", left: 0, right: 0, height: "24px", pointerEvents: "none", zIndex: 15 }}>
            {(videoClips && videoClips.length > 0 ? videoClips : [{ id: "v1", name: "Footage", start: 0, end: safeDuration }]).map((clip) => {
              const leftPx = clip.start * safePps;
              const widthPx = Math.max(24, (clip.end - clip.start) * safePps);

              return (
                <div
                  key={clip.id}
                  style={{
                    position: "absolute",
                    left: `${leftPx}px`,
                    width: `${widthPx}px`,
                    height: "22px",
                    borderRadius: "4px",
                    backgroundColor: "#10344C",
                    border: "1px solid rgba(6, 182, 212, 0.4)",
                    display: "flex",
                    alignItems: "center",
                    overflow: "hidden",
                    pointerEvents: "auto",
                  }}
                >
                  {clip.thumbnailUrl && (
                    <img src={clip.thumbnailUrl} alt="thumb" style={{ height: "100%", width: "36px", objectFit: "cover", borderRight: "1px solid rgba(6, 182, 212, 0.3)" }} />
                  )}
                  <span style={{ fontSize: "9px", fontFamily: "monospace", color: "#67E8F9", padding: "0 6px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {clip.name}
                  </span>
                </div>
              );
            })}
          </div>

          {/* TRACK 3: STATIC AUDIO WAVEFORM CANVAS (ZERO LAG) */}
          <div style={{ position: "absolute", top: "86px", left: 0, right: 0, height: "36px", pointerEvents: "none", zIndex: 10, opacity: 0.85 }}>
            <canvas ref={waveformCanvasRef} style={{ height: "100%", width: `${timelineWidthPx}px`, display: "block" }} />
          </div>

          {/* ── 7. DIRECT HARDWARE-TRANSFORMED PLAYHEAD (0 React Re-renders) ── */}
          <div
            ref={playheadRef}
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 0,
              width: "2px",
              zIndex: 60,
              pointerEvents: "none",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              transform: "translate3d(0, 0, 0)",
              willChange: "transform",
            }}
          >
            <div
              onPointerDown={handleTimelinePointerDown}
              style={{
                width: "14px",
                height: "18px",
                backgroundColor: "var(--accent-amber)",
                borderRadius: "0 0 4px 4px",
                cursor: "ew-resize",
                pointerEvents: "auto",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: isScrubbing ? "0 0 14px rgba(245,158,11,1)" : "0 0 6px rgba(245,158,11,0.6)",
                transform: isScrubbing ? "scale(1.2)" : "scale(1)",
              }}
            >
              <div style={{ width: "2px", height: "8px", backgroundColor: "#000" }} />
            </div>

            <div style={{ width: "1.5px", flex: 1, backgroundColor: "var(--accent-amber)", boxShadow: "0 0 4px rgba(245,158,11,0.5)" }} />
          </div>

        </div>
      </div>
    </div>
  );
};

function formatTimecode(seconds: number): string {
  if (isNaN(seconds)) return "00:00.00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const millis = Math.floor((seconds % 1) * 100);
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}.${millis.toString().padStart(2, "0")}`;
}