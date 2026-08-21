import React, { useRef, useState, useCallback, useMemo } from "react";
import { useTimelineDrag } from "../../hooks/useTimelineDrag";
import { buildSnapTargets } from "../../services/snapEngine";
import { CaptionLine, WordItem } from "../../types";

interface TimelineProps {
  lines: CaptionLine[];
  transcript: WordItem[];
  playheadTime: number;
  totalDuration: number;
  pixelsPerSecond: number;
  viewMode: "LINE" | "WORD";
  snappingEnabled: boolean;
  waveformPeaks: number[];
  onToggleSnapping: () => void;
  onSeek: (time: number) => void;
  onSelectCaption: (id: string) => void;
  onUpdateCaptionTiming: (id: string, start: number, end: number) => void;
  onZoomChange?: (newPps: number) => void;
}

export const Timeline: React.FC<TimelineProps> = ({
  lines,
  transcript,
  playheadTime,
  totalDuration,
  pixelsPerSecond,
  viewMode,
  snappingEnabled,
  waveformPeaks,
  onToggleSnapping,
  onSeek,
  onSelectCaption,
  onUpdateCaptionTiming,
  onZoomChange,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isScrubbingRef = useRef<boolean>(false);
  const [isScrubbing, setIsScrubbing] = useState<boolean>(false);

  // ── 1. Caption Drag & Snap Hook ──
  const {
    dragState,
    startDrag,
    onPointerMove: onCaptionPointerMove,
    onPointerUp: onCaptionPointerUp,
  } = useTimelineDrag({
    pixelsPerSecond,
    maxDuration: totalDuration,
    snappingEnabled,
    onCommit: onUpdateCaptionTiming,
  });

  const snapTargets = useMemo(
    () => buildSnapTargets(lines, dragState?.activeId || null, playheadTime),
    [lines, dragState?.activeId, playheadTime]
  );

  // ── 2. Playhead Scrubbing Logic (PointerCapture based) ──
  const calculateTimeFromPointer = useCallback(
    (clientX: number): number => {
      if (!scrollContainerRef.current) return 0;
      const rect = scrollContainerRef.current.getBoundingClientRect();
      const scrollLeft = scrollContainerRef.current.scrollLeft;
      const offsetX = clientX - rect.left + scrollLeft;
      const rawTime = offsetX / pixelsPerSecond;
      return Math.max(0, Math.min(totalDuration, rawTime));
    },
    [pixelsPerSecond, totalDuration]
  );

  const startScrubbing = useCallback(
    (e: React.PointerEvent) => {
      // Strictly left click only for playhead scrubbing
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();

      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {}

      isScrubbingRef.current = true;
      setIsScrubbing(true);

      const targetTime = calculateTimeFromPointer(e.clientX);
      onSeek(targetTime);
    },
    [calculateTimeFromPointer, onSeek]
  );

  const onScrubMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isScrubbingRef.current) return;
      const targetTime = calculateTimeFromPointer(e.clientX);
      onSeek(targetTime);
    },
    [calculateTimeFromPointer, onSeek]
  );

  const stopScrubbing = useCallback(
    (e: React.PointerEvent) => {
      if (!isScrubbingRef.current) return;
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
      isScrubbingRef.current = false;
      setIsScrubbing(false);
    },
    []
  );

  // ── 3. Combined Pointer Event Dispatcher ──
  const handleGlobalPointerMove = (e: React.PointerEvent) => {
    if (isScrubbingRef.current) {
      onScrubMove(e);
    } else if (dragState) {
      onCaptionPointerMove(e);
    }
  };

  const handleGlobalPointerUp = (e: React.PointerEvent) => {
    if (isScrubbingRef.current) {
      stopScrubbing(e);
    }
    if (dragState) {
      onCaptionPointerUp(e);
    }
  };

  const timelineWidthPx = Math.max(1000, totalDuration * pixelsPerSecond);

  // ── 4. Generate Time Ruler Markers ──
  const timeMarkers = useMemo(() => {
    const markers: { time: number; label: string }[] = [];
    const step = pixelsPerSecond < 40 ? 5 : pixelsPerSecond < 80 ? 2 : 1;
    for (let t = 0; t <= totalDuration; t += step) {
      const mins = Math.floor(t / 60);
      const secs = Math.floor(t % 60);
      markers.push({
        time: t,
        label: `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`,
      });
    }
    return markers;
  }, [totalDuration, pixelsPerSecond]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        userSelect: "none",
        backgroundColor: "#0C0D0E",
        borderTop: "1px solid rgba(255, 255, 255, 0.08)",
      }}
    >
      {/* ── Sub-Toolbar: Snapping, Timecode, Zoom ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "4px 14px",
          backgroundColor: "#141517",
          borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
          fontSize: "11px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button
            onClick={onToggleSnapping}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "2px 8px",
              borderRadius: "4px",
              fontSize: "10px",
              fontWeight: "700",
              border: snappingEnabled ? "1px solid rgba(245, 158, 11, 0.4)" : "1px solid rgba(255, 255, 255, 0.08)",
              background: snappingEnabled ? "rgba(245, 158, 11, 0.12)" : "#1C1D21",
              color: snappingEnabled ? "#F59E0B" : "#71717A",
              cursor: "pointer",
            }}
            title="Magnetic Snapping (Hold Shift while dragging to invert)"
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M6 3v7a6 6 0 0 0 12 0V3M6 3h4M14 3h4" />
            </svg>
            Magnet {snappingEnabled ? "ON" : "OFF"}
          </button>
          <span style={{ fontSize: "10px", color: "#52525B" }}>Hold Shift while dragging to invert</span>
        </div>

        {/* Timecode Readout */}
        <div style={{ fontFamily: "monospace", fontSize: "11px", color: "#F4F4F5", fontWeight: "700" }}>
          <span style={{ color: "#F59E0B" }}>{formatTimecode(playheadTime)}</span>
          <span style={{ color: "#52525B", margin: "0 4px" }}>/</span>
          <span style={{ color: "#A1A1AA" }}>{formatTimecode(totalDuration)}</span>
        </div>

        {/* Zoom Controls */}
        {onZoomChange && (
          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <button
              onClick={() => onZoomChange(Math.max(20, pixelsPerSecond - 15))}
              style={{ padding: "2px 6px", background: "#1C1D21", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "4px", color: "#A1A1AA", cursor: "pointer", fontSize: "10px" }}
              title="Zoom Out"
            >
              -
            </button>
            <span style={{ fontSize: "10px", color: "#71717A", minWidth: "36px", textAlign: "center" }}>
              {Math.round((pixelsPerSecond / 50) * 100)}%
            </span>
            <button
              onClick={() => onZoomChange(Math.min(200, pixelsPerSecond + 15))}
              style={{ padding: "2px 6px", background: "#1C1D21", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "4px", color: "#A1A1AA", cursor: "pointer", fontSize: "10px" }}
              title="Zoom In"
            >
              +
            </button>
          </div>
        )}
      </div>

      {/* ── Scrollable Track Canvas ── */}
      <div
        ref={scrollContainerRef}
        style={{
          position: "relative",
          flex: 1,
          overflowX: "auto",
          overflowY: "hidden",
          backgroundColor: "#0C0D0E",
        }}
        onPointerMove={handleGlobalPointerMove}
        onPointerUp={handleGlobalPointerUp}
      >
        <div style={{ width: `${timelineWidthPx}px`, height: "100%", position: "relative" }}>
          
          {/* ── 1. TIME RULER (Click or drag to scrub playhead) ── */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: "20px",
              backgroundColor: "#141517",
              borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
              cursor: "ew-resize",
              zIndex: 10,
            }}
            onPointerDown={startScrubbing}
          >
            {timeMarkers.map((m) => (
              <div
                key={m.time}
                style={{
                  position: "absolute",
                  left: `${m.time * pixelsPerSecond}px`,
                  top: 0,
                  bottom: 0,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "flex-end",
                  pointerEvents: "none",
                  borderLeft: "1px solid rgba(255, 255, 255, 0.08)",
                  paddingLeft: "3px",
                }}
              >
                <span style={{ fontSize: "8px", fontFamily: "monospace", color: "#71717A", marginBottom: "2px" }}>
                  {m.label}
                </span>
              </div>
            ))}
          </div>

          {/* ── 2. TRACK BACKGROUND (Click empty space to seek) ── */}
          <div
            style={{
              position: "absolute",
              top: "20px",
              bottom: 0,
              left: 0,
              right: 0,
              cursor: "pointer",
              zIndex: 0,
            }}
            onPointerDown={startScrubbing}
          />

          {/* ── 3. MAGNETIC SNAP CYAN GUIDE LINE ── */}
          {dragState?.snapLineTime !== null && dragState?.snapLineTime !== undefined && (
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: `${dragState.snapLineTime * pixelsPerSecond}px`,
                width: "2px",
                backgroundColor: "#06B6D4",
                boxShadow: "0 0 8px rgba(6, 182, 212, 0.9)",
                zIndex: 40,
                pointerEvents: "none",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: "22px",
                  left: "-22px",
                  backgroundColor: "#06B6D4",
                  color: "#000",
                  fontSize: "8px",
                  fontWeight: "800",
                  padding: "1px 4px",
                  borderRadius: "2px",
                  fontFamily: "monospace",
                }}
              >
                {dragState.snapLineTime.toFixed(2)}s
              </div>
            </div>
          )}

          {/* ── 4. TRACK 1: LINE TRACK (Caption Blocks) ── */}
          <div style={{ position: "absolute", top: "24px", left: 0, right: 0, height: "36px", pointerEvents: "none", zIndex: 20 }}>
            {lines.map((item) => {
              const isDragging = dragState?.activeId === item.id;
              const start = isDragging ? dragState.currentStart : item.start;
              const end = isDragging ? dragState.currentEnd : item.end;
              const leftPx = start * pixelsPerSecond;
              const widthPx = Math.max(16, (end - start) * pixelsPerSecond);
              const isActive = playheadTime >= start && playheadTime <= end;

              return (
                <div
                  key={item.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectCaption(item.id);
                  }}
                  style={{
                    position: "absolute",
                    left: `${leftPx}px`,
                    width: `${widthPx}px`,
                    height: "30px",
                    top: "3px",
                    borderRadius: "4px",
                    border: isDragging
                      ? "1px solid #F59E0B"
                      : isActive
                      ? "1px solid rgba(245, 158, 11, 0.6)"
                      : "1px solid rgba(255, 255, 255, 0.08)",
                    background: isDragging
                      ? "rgba(245, 158, 11, 0.25)"
                      : isActive
                      ? "linear-gradient(135deg, #1C1D21, #27272A)"
                      : "#141517",
                    color: isActive ? "#F59E0B" : "#F4F4F5",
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
                    // Prevent this from triggering a playhead scrub
                    e.stopPropagation();
                    startDrag(e, item.id, "move", item.start, item.end, snapTargets);
                  }}
                >
                  {/* Left Trim Handle */}
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: "8px",
                      cursor: "ew-resize",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      startDrag(e, item.id, "trim-start", item.start, item.end, snapTargets);
                    }}
                  >
                    <div style={{ width: "2px", height: "14px", backgroundColor: "rgba(255, 255, 255, 0.3)" }} />
                  </div>

                  {/* Text Snippet */}
                  <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", width: "100%", pointerEvents: "none" }}>
                    {item.words.map((w) => w.word).join(" ")}
                  </div>

                  {/* Right Trim Handle */}
                  <div
                    style={{
                      position: "absolute",
                      right: 0,
                      top: 0,
                      bottom: 0,
                      width: "8px",
                      cursor: "ew-resize",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      startDrag(e, item.id, "trim-end", item.start, item.end, snapTargets);
                    }}
                  >
                    <div style={{ width: "2px", height: "14px", backgroundColor: "rgba(255, 255, 255, 0.3)" }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── 5. TRACK 2: WORD TRACK (Micro Syllable Chips) ── */}
          <div style={{ position: "absolute", top: "62px", left: 0, right: 0, height: "22px", pointerEvents: "none", zIndex: 15 }}>
            {transcript.map((w, wIdx) => {
              const wLeft = w.start * pixelsPerSecond;
              const wWidth = Math.max(10, (w.end - w.start) * pixelsPerSecond);
              const isWordActive = playheadTime >= w.start && playheadTime <= w.end;

              return (
                <div
                  key={w.id || wIdx}
                  style={{
                    position: "absolute",
                    left: `${wLeft}px`,
                    width: `${wWidth}px`,
                    height: "16px",
                    top: "3px",
                    background: isWordActive ? "#06B6D4" : "rgba(255, 255, 255, 0.05)",
                    color: isWordActive ? "#000" : "#71717A",
                    borderRadius: "3px",
                    fontSize: "8px",
                    fontWeight: "700",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    border: "1px solid rgba(255, 255, 255, 0.04)",
                  }}
                >
                  {w.word}
                </div>
              );
            })}
          </div>

          {/* ── 6. AUDIO WAVEFORM PEAKS TRACK ── */}
          <div style={{ position: "absolute", top: "86px", left: 0, right: 0, height: "36px", display: "flex", alignItems: "center", gap: "2px", opacity: 0.85, paddingLeft: "4px", pointerEvents: "none", zIndex: 5 }}>
            {(waveformPeaks.length > 0 ? waveformPeaks : Array.from({ length: 400 }).map((_, i) => Math.abs(Math.sin(i * 0.3) * 0.6))).map((peak, i) => {
              const height = Math.max(3, peak * 28);
              const isPast = (i / waveformPeaks.length) <= (playheadTime / Math.max(totalDuration, 1));
              return (
                <div
                  key={i}
                  style={{
                    width: "2px",
                    height: `${height}px`,
                    backgroundColor: isPast ? "#F59E0B" : "#27272A",
                    borderRadius: "1px",
                  }}
                />
              );
            })}
          </div>

          {/* ── 7. DRAGGABLE PLAYHEAD NEEDLE (Z-Index 50) ── */}
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: `${playheadTime * pixelsPerSecond}px`,
              width: "2px",
              zIndex: 50,
              pointerEvents: "none",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            {/* Top Chevron Handle (Pointer Events Active to Grab Directly) */}
            <div
              style={{
                width: "14px",
                height: "16px",
                backgroundColor: "#F59E0B",
                borderRadius: "0 0 4px 4px",
                cursor: "ew-resize",
                pointerEvents: "auto",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: isScrubbing ? "0 0 12px rgba(245,158,11,0.9)" : "0 0 6px rgba(245,158,11,0.5)",
                transform: isScrubbing ? "scale(1.15)" : "scale(1)",
                transition: "transform 0.1s ease-out",
              }}
              onPointerDown={startScrubbing}
            >
              <div style={{ width: "2px", height: "8px", backgroundColor: "#000" }} />
            </div>

            {/* Vertical Needle Line (Pointer Events None to pass through to underlying tracks) */}
            <div style={{ width: "1.5px", flex: 1, backgroundColor: "#F59E0B", boxShadow: "0 0 4px rgba(245,158,11,0.4)" }} />
          </div>

        </div>
      </div>
    </div>
  );
};

function formatTimecode(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const millis = Math.floor((seconds % 1) * 100);
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}.${millis.toString().padStart(2, "0")}`;
}