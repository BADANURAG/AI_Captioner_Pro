import React, { useState } from "react";
import { CaptionLine, WordItem } from "../../types";

interface TranscriptPanelProps {
  lines: CaptionLine[];
  activeLineId: string | null;
  onSelectLine: (id: string) => void;
  onUpdateLineText: (lineId: string, newText: string) => void;
  onToggleWordEmphasis: (lineId: string, wordId: string) => void;
  onSplitAtWord: (lineId: string, wordId: string) => void;
  onMergeWithBelow: (lineIndex: number) => void;
  onMergeWithAbove: (lineIndex: number) => void;
  onRechunkCaptions: (maxWords: number, minDuration: number, gapFrames: number) => void;
  onAutoEmphasize?: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export const TranscriptPanel: React.FC<TranscriptPanelProps> = ({
  lines = [],
  activeLineId,
  onSelectLine,
  onUpdateLineText,
  onToggleWordEmphasis,
  onSplitAtWord,
  onMergeWithBelow,
  onMergeWithAbove,
  onRechunkCaptions,
  onAutoEmphasize,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [maxWords, setMaxWords] = useState(4);
  const [minDuration, setMinDuration] = useState(0.8);
  const [gapFrames, setGapFrames] = useState(2);

  const [wordMenu, setWordMenu] = useState<{
    lineId: string;
    word: WordItem;
    x: number;
    y: number;
  } | null>(null);

  const handleWordClick = (e: React.MouseEvent, lineId: string, word: WordItem) => {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setWordMenu({
      lineId,
      word,
      x: rect.left,
      y: rect.bottom + 4,
    });
  };

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        backgroundColor: "#121316",
        color: "#E4E4E7",
        display: "flex",
        flexDirection: "column",
        userSelect: "none",
        overflow: "hidden",
      }}
      onClick={() => setWordMenu(null)}
    >
      {/* ── TOP HEADER: CAPTION SETTINGS, AUTO-EMPHASIZE & UNDO/REDO ── */}
      <div style={{ padding: "12px", borderBottom: "1px solid #22242A", backgroundColor: "#141518", display: "flex", flexDirection: "column", gap: "8px", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <button
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "11px",
              fontWeight: "700",
              color: "#F59E0B",
              background: "transparent",
              border: "none",
              cursor: "pointer",
              textTransform: "uppercase",
            }}
          >
            ⚙ Caption Settings {isSettingsOpen ? "▴" : "▾"}
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            {/* ⚡ Auto-Emphasize Button */}
            {onAutoEmphasize && (
              <button
                onClick={onAutoEmphasize}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  backgroundColor: "rgba(245, 158, 11, 0.15)",
                  border: "1px solid rgba(245, 158, 11, 0.4)",
                  color: "#F59E0B",
                  fontSize: "10px",
                  fontWeight: "800",
                  padding: "3px 8px",
                  borderRadius: "4px",
                  cursor: "pointer",
                }}
                title="Automatically detect and emphasize high-impact keywords (1 per line)"
              >
                ⚡ Auto-Emphasize
              </button>
            )}

            <div style={{ display: "flex", gap: "3px" }}>
              <button onClick={onUndo} disabled={!canUndo} style={{ padding: "3px 6px", background: "#1E1F26", border: "none", color: canUndo ? "#FFF" : "#52525B", borderRadius: "4px", cursor: "pointer", fontSize: "11px" }}>↺</button>
              <button onClick={onRedo} disabled={!canRedo} style={{ padding: "3px 6px", background: "#1E1F26", border: "none", color: canRedo ? "#FFF" : "#52525B", borderRadius: "4px", cursor: "pointer", fontSize: "11px" }}>↻</button>
            </div>
          </div>
        </div>

        {/* ── CHUNKING SETTINGS DROPDOWN ── */}
        {isSettingsOpen && (
          <div style={{ backgroundColor: "#18191E", padding: "12px", borderRadius: "8px", border: "1px solid #2A2B33", display: "flex", flexDirection: "column", gap: "10px" }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#A1A1AA" }}>
                <span>Max words per caption</span>
                <span style={{ color: "#F59E0B", fontFamily: "monospace" }}>{maxWords} words</span>
              </div>
              <input type="range" min={2} max={8} value={maxWords} onChange={(e) => setMaxWords(Number(e.target.value))} style={{ width: "100%", accentColor: "#F59E0B" }} />
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#A1A1AA" }}>
                <span>Min duration (seconds)</span>
                <span style={{ color: "#F59E0B", fontFamily: "monospace" }}>{minDuration}s</span>
              </div>
              <input type="range" min={0.2} max={4.0} step={0.1} value={minDuration} onChange={(e) => setMinDuration(Number(e.target.value))} style={{ width: "100%", accentColor: "#F59E0B" }} />
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#A1A1AA" }}>
                <span>Gap threshold (frames)</span>
                <span style={{ color: "#F59E0B", fontFamily: "monospace" }}>{gapFrames}</span>
              </div>
              <input type="range" min={0} max={12} value={gapFrames} onChange={(e) => setGapFrames(Number(e.target.value))} style={{ width: "100%", accentColor: "#F59E0B" }} />
            </div>

            <button
              onClick={() => onRechunkCaptions(maxWords, minDuration, gapFrames)}
              style={{ width: "100%", backgroundColor: "#F59E0B", color: "#000", fontWeight: "800", padding: "6px 0", borderRadius: "4px", fontSize: "11px", border: "none", cursor: "pointer" }}
            >
              Create captions
            </button>
          </div>
        )}
      </div>

      {/* ── CAPTION LINES LIST ── */}
      <div style={{ flex: 1, overflowY: "auto", padding: "12px", display: "flex", flexDirection: "column", gap: "10px" }}>
        {(lines || []).map((line, idx) => {
          const isActive = activeLineId === line.id;

          return (
            <div
              key={line.id || `line-${idx}`}
              onClick={() => onSelectLine(line.id)}
              style={{
                padding: "10px",
                borderRadius: "8px",
                border: isActive ? "1px solid #F59E0B" : "1px solid #25262E",
                backgroundColor: isActive ? "#18191E" : "#16171B",
                cursor: "pointer",
              }}
            >
              {/* Header: Line Number & Merge Controls */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "10px", color: "#71717A", fontFamily: "monospace", marginBottom: "8px" }}>
                <div>
                  <span style={{ color: "#F59E0B", fontWeight: "700" }}>Line {idx + 1} </span>
                  <span>({(line.start || 0).toFixed(1)}s → {(line.end || 0).toFixed(1)}s)</span>
                </div>

                <div style={{ display: "flex", gap: "4px" }}>
                  {idx > 0 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onMergeWithAbove(idx);
                      }}
                      style={{ background: "#22242A", border: "none", color: "#A1A1AA", borderRadius: "3px", padding: "2px 6px", cursor: "pointer", fontSize: "10px" }}
                      title="Merge with line above"
                    >
                      ↑ Merge
                    </button>
                  )}
                  {idx < lines.length - 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onMergeWithBelow(idx);
                      }}
                      style={{ background: "#22242A", border: "none", color: "#A1A1AA", borderRadius: "3px", padding: "2px 6px", cursor: "pointer", fontSize: "10px" }}
                      title="Merge with line below"
                    >
                      ↓ Merge
                    </button>
                  )}
                </div>
              </div>

              {/* Word Chips Row */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {(line.words || []).map((word) => (
                  <button
                    key={word.id || word.word || word.text}
                    onClick={(e) => handleWordClick(e, line.id, word)}
                    style={{
                      padding: "4px 8px",
                      borderRadius: "4px",
                      fontSize: "12px",
                      fontWeight: word.isEmphasized ? "800" : "500",
                      border: word.isEmphasized ? "1px solid #F59E0B" : "1px solid #30323C",
                      backgroundColor: word.isEmphasized ? "rgba(245, 158, 11, 0.2)" : "#202228",
                      color: word.isEmphasized ? "#FDE047" : "#D4D4D8",
                      cursor: "pointer",
                    }}
                  >
                    {word.word || word.text}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── CONTEXT MENU POPOVER ON WORD CLICK ── */}
      {wordMenu && (
        <div
          style={{
            position: "fixed",
            left: `${wordMenu.x}px`,
            top: `${wordMenu.y}px`,
            backgroundColor: "#18191E",
            border: "1px solid #2E3038",
            borderRadius: "6px",
            padding: "4px",
            boxShadow: "0 10px 25px rgba(0,0,0,0.8)",
            zIndex: 10000,
            display: "flex",
            flexDirection: "column",
            gap: "2px",
            width: "180px",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              const updated = prompt("Edit word text:", wordMenu.word.word || wordMenu.word.text);
              if (updated !== null && updated.trim()) {
                onUpdateLineText(wordMenu.lineId, updated.trim());
              }
              setWordMenu(null);
            }}
            style={{ width: "100%", padding: "6px 8px", background: "transparent", color: "#F4F4F5", border: "none", borderRadius: "4px", fontSize: "11px", textAlign: "left", cursor: "pointer" }}
          >
            ✎ Edit word
          </button>

          <button
            onClick={() => {
              onToggleWordEmphasis(wordMenu.lineId, wordMenu.word.id || "");
              setWordMenu(null);
            }}
            style={{ width: "100%", padding: "6px 8px", background: "transparent", color: "#F59E0B", border: "none", borderRadius: "4px", fontSize: "11px", fontWeight: "700", textAlign: "left", cursor: "pointer" }}
          >
            ⚡ {wordMenu.word.isEmphasized ? "Remove emphasis" : "Emphasize (Make Standout)"}
          </button>

          <button
            onClick={() => {
              onSplitAtWord(wordMenu.lineId, wordMenu.word.id || "");
              setWordMenu(null);
            }}
            style={{ width: "100%", padding: "6px 8px", background: "transparent", color: "#06B6D4", border: "none", borderRadius: "4px", fontSize: "11px", fontWeight: "600", textAlign: "left", cursor: "pointer" }}
          >
            ⌿ Next line (Split here)
          </button>
        </div>
      )}
    </div>
  );
};