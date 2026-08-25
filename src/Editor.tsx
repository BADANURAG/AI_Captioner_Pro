import { useState } from "react";
import { Player } from "@remotion/player";
import { CaptionVideo } from "./CaptionVideo";
import { StyleConfig, WordItem } from "./types";
import { defaultStyleConfig } from "./presets";
import initialCaptions from "./captions.json";

export default function Editor() {
  const [transcript, setTranscript] = useState<WordItem[]>(initialCaptions);
  const [styleConfig, setStyleConfig] = useState<StyleConfig>(() => ({
    ...defaultStyleConfig,
    preset: "hormozi",
    fontSize: 68,
    chunkSize: 3,
  }));

  const lastWord = transcript[transcript.length - 1];
  const totalFrames = Math.ceil((lastWord?.end || 10) * 30) + 30;

  // Real-time word editing
  const updateWord = (index: number, newText: string) => {
    const updated = [...transcript];
    updated[index].word = newText;
    setTranscript(updated);
  };

  return (
    <div style={{ display: "flex", height: "100vh", backgroundColor: "#0F172A", color: "#F8FAFC", fontFamily: "system-ui, sans-serif" }}>
      
      {/* LEFT: Video Player Preview */}
      <div style={{ flex: "1 1 55%", display: "flex", justifyContent: "center", alignItems: "center", padding: "24px" }}>
        <div style={{ width: "360px", height: "640px", borderRadius: "16px", overflow: "hidden", boxShadow: "0 20px 50px rgba(0,0,0,0.6)", border: "1px solid #334155" }}>
          <Player
            component={CaptionVideo}
            inputProps={{ transcript, styleConfig }}
            durationInFrames={totalFrames}
            fps={30}
            compositionWidth={1080}
            compositionHeight={1920}
            style={{ width: "100%", height: "100%" }}
            controls
            initiallyMuted
            logLevel="trace"
          />
        </div>
      </div>

      {/* RIGHT: Controls & Transcript Editor */}
      <div style={{ flex: "1 1 45%", borderLeft: "1px solid #1E293B", padding: "28px", display: "flex", flexDirection: "column", gap: "24px", overflowY: "auto" }}>
        <div>
          <h2 style={{ margin: "0 0 6px 0", fontSize: "22px", fontWeight: "700" }}>Captik-Style Studio</h2>
          <p style={{ margin: 0, color: "#94A3B8", fontSize: "14px" }}>Customize your AI captions in real time</p>
        </div>

        {/* 1. PRESET SELECTOR */}
        <div>
          <label style={{ fontSize: "13px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "1px", color: "#64748B" }}>Style Presets</label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "10px", marginTop: "8px" }}>
            {(["hormozi", "neon", "pill", "cyber"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setStyleConfig({ ...styleConfig, preset: p })}
                style={{
                  padding: "12px",
                  borderRadius: "10px",
                  border: styleConfig.preset === p ? "2px solid #38BDF8" : "1px solid #334155",
                  backgroundColor: styleConfig.preset === p ? "#0369A1" : "#1E293B",
                  color: "#FFF",
                  fontWeight: "bold",
                  textTransform: "capitalize",
                  cursor: "pointer",
                }}
              >
                {p === "hormozi" ? "⚡ Hormozi Classic" : p === "neon" ? "✨ Neon Glow" : p === "pill" ? "💊 Clean Pill" : "👾 Cyber Slant"}
              </button>
            ))}
          </div>
        </div>

        {/* 2. CHUNK SIZE & FONT CONTROLS */}
        <div style={{ display: "flex", gap: "16px" }}>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: "12px", color: "#94A3B8" }}>Words Per Screen: {styleConfig.chunkSize}</label>
            <input
              type="range"
              min="1"
              max="6"
              value={styleConfig.chunkSize}
              onChange={(e) => setStyleConfig({ ...styleConfig, chunkSize: Number(e.target.value) })}
              style={{ width: "100%", marginTop: "6px" }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: "12px", color: "#94A3B8" }}>Font Size: {styleConfig.fontSize}px</label>
            <input
              type="range"
              min="40"
              max="100"
              value={styleConfig.fontSize}
              onChange={(e) => setStyleConfig({ ...styleConfig, fontSize: Number(e.target.value) })}
              style={{ width: "100%", marginTop: "6px" }}
            />
          </div>
        </div>

        {/* 3. LIVE TRANSCRIPT EDITING */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <label style={{ fontSize: "13px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "1px", color: "#64748B", marginBottom: "8px" }}>
            Edit Transcript (Click to fix typos)
          </label>
          <div style={{ flex: 1, maxHeight: "300px", overflowY: "auto", display: "flex", flexWrap: "wrap", gap: "8px", padding: "14px", backgroundColor: "#020617", borderRadius: "12px", border: "1px solid #1E293B" }}>
            {transcript.map((item, idx) => (
              <input
                key={idx}
                value={item.word}
                onChange={(e) => updateWord(idx, e.target.value)}
                style={{
                  backgroundColor: "#1E293B",
                  border: "1px solid #334155",
                  color: "#F8FAFC",
                  padding: "6px 10px",
                  borderRadius: "6px",
                  fontSize: "14px",
                  width: `${Math.max(item.word.length * 10 + 20, 50)}px`,
                  textAlign: "center",
                }}
              />
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}