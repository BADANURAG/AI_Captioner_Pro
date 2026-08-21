import React, { useMemo } from "react";
import { useTimelineDrag } from "../../hooks/useTimelineDrag";
import { buildSnapTargets } from "../../services/snapEngine";
import { CaptionLine, WordItem } from "../../types";

interface TimelineTrackProps {
  lines: CaptionLine[];
  transcript: WordItem[];
  playheadTime: number;
  totalDuration: number;
  pixelsPerSecond: number;
  viewMode: "LINE" | "WORD";
  snappingEnabled: boolean;
  waveformPeaks: number[];
  onToggleSnapping: () => void;
  onSelectLine: (id: string) => void;
  onUpdateLineTiming: (id: string, start: number, end: number) => void;
  onSeek: (seconds: number) => void;
}

export const TimelineTrack: React.FC<TimelineTrackProps> = ({
  lines,
  transcript,
  playheadTime,
  totalDuration,
  pixelsPerSecond,
  viewMode,
  snappingEnabled,
  waveformPeaks,
  onToggleSnapping,
  onSelectLine,
  onUpdateLineTiming,
  onSeek,
}) => {
  const { dragState, startDrag, onPointerMove, onPointerUp } = useTimelineDrag({
    pixelsPerSecond,
    maxDuration: totalDuration,
    snappingEnabled,
    onCommit: onUpdateLineTiming,
  });

  const snapTargets = useMemo(
    () => buildSnapTargets(lines, dragState?.activeId || null, playheadTime),
    [lines, dragState?.activeId, playheadTime]
  );

  const timelineTotalWidth = Math.max(1200, totalDuration * pixelsPerSecond);

  const formatTimeRuler = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        userSelect: "none",
        backgroundColor: "#0C0D0E",
      }}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      {/* ── Sub-Toolbar: Snapping & Block Indicator ── */}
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
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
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
            title="Toggle Magnetic Snapping (Hold Shift to invert)"
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M6 3v7a6 6 0 0 0 12 0V3M6 3h4M14 3h4" />
            </svg>
            Magnet {snappingEnabled ? "ON" : "OFF"}
          </button>
          <span style={{ fontSize: "10px", color: "#52525B" }}>Hold Shift while dragging to invert</span>
        </div>

        <div style={{ fontSize: "10px", color: "#71717A", fontFamily: "monospace" }}>
          {lines.length} Caption Segments
        </div>
      </div>

      {/* ── Scrollable Track Canvas ── */}
      <div
        style={{
          position: "relative",
          flex: 1,
          overflowX: "auto",
          overflowY: "hidden",
          backgroundColor: "#0C0D0E",
        }}
      >
        <div style={{ width: `${timelineTotalWidth}px`, height: "100%", position: "relative" }}>
          {/* Vertical Cyan Snap Guide Line */}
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
                zIndex: 60,
                pointerEvents: "none",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: "2px",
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

          {/* Time Ruler */}
          <div
            style={{
              height: "16px",
              borderBottom: "1px solid rgba(255, 255, 255, 0.04)",
              display: "flex",
              position: "relative",
            }}
          >
            {Array.from({ length: Math.ceil(totalDuration) + 1 }).map((_, sec) => (
              <div
                key={sec}
                style={{
                  position: "absolute",
                  left: `${sec * pixelsPerSecond}px`,
                  borderLeft: "1px solid rgba(255, 255, 255, 0.08)",
                  paddingLeft: "3px",
                  fontSize: "8px",
                  color: "#71717A",
                  fontFamily: "monospace",
                }}
              >
                {formatTimeRuler(sec)}
              </div>
            ))}
          </div>

          {/* TRACK 1: LINE TRACK (Direct Move & Trim) */}
          <div style={{ height: "34px", marginTop: "4px", position: "relative" }}>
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
                  onClick={() => onSelectLine(item.id)}
                  style={{
                    position: "absolute",
                    left: `${leftPx}px`,
                    width: `${widthPx}px`,
                    height: "28px",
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
                    zIndex: isDragging ? 40 : 20,
                    boxShadow: isDragging ? "0 4px 12px rgba(0,0,0,0.5)" : "none",
                  }}
                  onPointerDown={(e) => startDrag(e, item.id, "move", item.start, item.end, snapTargets)}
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
                    onPointerDown={(e) => startDrag(e, item.id, "trim-start", item.start, item.end, snapTargets)}
                  >
                    <div style={{ width: "2px", height: "14px", backgroundColor: "rgba(255, 255, 255, 0.3)" }} />
                  </div>

                  {/* Caption Snippet */}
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
                    onPointerDown={(e) => startDrag(e, item.id, "trim-end", item.start, item.end, snapTargets)}
                  >
                    <div style={{ width: "2px", height: "14px", backgroundColor: "rgba(255, 255, 255, 0.3)" }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* TRACK 2: WORD TRACK (Micro Syllable Chips) */}
          <div style={{ height: "22px", position: "relative" }}>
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
                    pointerEvents: "none",
                  }}
                >
                  {w.word}
                </div>
              );
            })}
          </div>

          {/* Audio Waveform Track */}
          <div style={{ height: "36px", display: "flex", alignItems: "center", gap: "2px", opacity: 0.85, paddingLeft: "4px" }}>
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

          {/* Red Playhead Needle */}
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: `${playheadTime * pixelsPerSecond}px`,
              width: "2px",
              backgroundColor: "#EF4444",
              zIndex: 50,
              pointerEvents: "none",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 0,
                left: "-4px",
                width: "10px",
                height: "10px",
                backgroundColor: "#EF4444",
                clipPath: "polygon(50% 100%, 0 0, 100% 0)",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};