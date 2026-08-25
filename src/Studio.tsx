import React, { useState } from "react";
import { Player } from "@remotion/player";
import { CaptionVideo } from "./CaptionVideo";
import { StyleConfig, WordItem } from "./types";
import { defaultStyleConfig } from "./presets";
import defaultCaptions from "./captions.json";

export default function Studio() {
  const [transcript, setTranscript] = useState<WordItem[]>(defaultCaptions);
  const [videoSrc, setVideoSrc] = useState<string>();
  const [styleConfig, setStyleConfig] = useState<StyleConfig>(() => ({
    ...defaultStyleConfig,
    preset: "hormozi",
    fontSize: 70,
    chunkSize: 3,
  }));

  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [rendering, setRendering] = useState(false);

  const lastWord = transcript[transcript.length - 1];
  const totalFrames = Math.max(Math.ceil((lastWord?.end || 10) * 30) + 30, 90);

  // 1. Upload & Auto-Transcribe Handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const file = e.target.files[0];

    const formData = new FormData();
    formData.append("video", file);

    setLoading(true);
    setStatusText("Uploading video & running Whisper AI...");

    try {
      const res = await fetch("http://localhost:5000/api/upload-and-transcribe", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setTranscript(data.transcript);
        setVideoSrc(data.videoFileName);
        setStatusText("Transcription complete!");
      }
    } catch {
      alert("Failed to transcribe video. Make sure server.js is running!");
    } finally {
      setLoading(false);
    }
  };

  // 2. Export MP4 Handler
  const handleExport = async () => {
    setRendering(true);
    setStatusText("Rendering final 1080x1920 MP4 on GPU...");

    try {
      const res = await fetch("http://localhost:5000/api/render-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript, styleConfig }),
      });
      const data = await res.json();
      if (data.success) {
        window.open("http://localhost:5000/download", "_blank");
      }
    } catch {
      alert("Rendering failed.");
    } finally {
      setRendering(false);
    }
  };

  const updateWord = (idx: number, newText: string) => {
    const updated = [...transcript];
    updated[idx].word = newText;
    setTranscript(updated);
  };

  return (
    <div style={{ display: "flex", height: "100vh", backgroundColor: "#090D16", color: "#F1F5F9", fontFamily: "Inter, system-ui, sans-serif" }}>
      
      {/* LEFT: Video Canvas Preview */}
      <div style={{ flex: "1 1 55%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px", position: "relative" }}>
        
        {/* Upload Button Overlay */}
        <div style={{ marginBottom: "16px", display: "flex", gap: "12px", alignItems: "center" }}>
          <label style={{
            backgroundColor: "#2563EB", color: "white", padding: "10px 20px", borderRadius: "10px", fontWeight: "600", cursor: "pointer", display: "inline-block", fontSize: "14px"
          }}>
            📁 Upload New Video
            <input type="file" accept="video/mp4" onChange={handleFileUpload} style={{ display: "none" }} />
          </label>
          
          <button
            onClick={handleExport}
            disabled={rendering || loading}
            style={{
              backgroundColor: rendering ? "#475569" : "#10B981",
              color: "white",
              padding: "10px 24px",
              borderRadius: "10px",
              fontWeight: "700",
              border: "none",
              cursor: rendering ? "not-allowed" : "pointer",
              fontSize: "14px",
            }}
          >
            {rendering ? "⚡ Rendering MP4..." : "🚀 Export Video"}
          </button>
        </div>

        {/* Remotion Live Canvas */}
        <div style={{ width: "360px", height: "640px", borderRadius: "18px", overflow: "hidden", boxShadow: "0 25px 60px rgba(0,0,0,0.8)", border: "1px solid #1E293B", backgroundColor: "black" }}>
          <Player
            component={CaptionVideo}
            inputProps={{ transcript, styleConfig, videoSrc }}
            durationInFrames={totalFrames}
            fps={30}
            compositionWidth={1080}
            compositionHeight={1920}
            style={{ width: "100%", height: "100%" }}
            controls
            autoPlay
            initiallyMuted
            logLevel="trace"
          />
        </div>

        {(loading || rendering) && (
          <p style={{ marginTop: "12px", color: "#38BDF8", fontSize: "14px", fontWeight: "600" }}>{statusText}</p>
        )}
      </div>

      {/* RIGHT: Style Presets & Live Transcript Editor */}
      <div style={{ flex: "1 1 45%", borderLeft: "1px solid #1E293B", padding: "32px", display: "flex", flexDirection: "column", gap: "28px", overflowY: "auto" }}>
        <div>
          <h2 style={{ margin: "0 0 6px 0", fontSize: "24px", fontWeight: "800", letterSpacing: "-0.5px" }}>Captik Studio</h2>
          <p style={{ margin: 0, color: "#64748B", fontSize: "14px" }}>AI Caption Generator & Motion Typography</p>
        </div>

        {/* 1. PRESET PICKER */}
        <div>
          <label style={{ fontSize: "12px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", color: "#94A3B8" }}>
            Caption Presets
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "10px", marginTop: "10px" }}>
            {(["hormozi", "neon", "pill", "cyber"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setStyleConfig({ ...styleConfig, preset: p })}
                style={{
                  padding: "14px",
                  borderRadius: "12px",
                  border: styleConfig.preset === p ? "2px solid #38BDF8" : "1px solid #1E293B",
                  backgroundColor: styleConfig.preset === p ? "#0F2942" : "#0F172A",
                  color: "#FFF",
                  fontWeight: "700",
                  textTransform: "capitalize",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                {p === "hormozi" ? "⚡ Hormozi Pop" : p === "neon" ? "✨ Neon Cyan" : p === "pill" ? "💊 Bubble Pill" : "👾 Cyber Slant"}
              </button>
            ))}
          </div>
        </div>

        {/* 2. CUSTOMIZERS */}
        <div style={{ display: "flex", gap: "20px" }}>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: "12px", color: "#94A3B8", fontWeight: "600" }}>Words Per Screen: {styleConfig.chunkSize}</label>
            <input
              type="range"
              min="1"
              max="5"
              value={styleConfig.chunkSize}
              onChange={(e) => setStyleConfig({ ...styleConfig, chunkSize: Number(e.target.value) })}
              style={{ width: "100%", marginTop: "8px" }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: "12px", color: "#94A3B8", fontWeight: "600" }}>Font Size: {styleConfig.fontSize}px</label>
            <input
              type="range"
              min="45"
              max="95"
              value={styleConfig.fontSize}
              onChange={(e) => setStyleConfig({ ...styleConfig, fontSize: Number(e.target.value) })}
              style={{ width: "100%", marginTop: "8px" }}
            />
          </div>
        </div>

        {/* 3. LIVE WORD-BY-WORD TRANSCRIPT */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <label style={{ fontSize: "12px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", color: "#94A3B8", marginBottom: "10px" }}>
            Live Transcript (Click word to edit)
          </label>
          <div style={{
            flex: 1,
            maxHeight: "340px",
            overflowY: "auto",
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            padding: "16px",
            backgroundColor: "#030712",
            borderRadius: "14px",
            border: "1px solid #1E293B"
          }}>
            {transcript.map((item, idx) => (
              <input
                key={idx}
                value={item.word}
                onChange={(e) => updateWord(idx, e.target.value)}
                style={{
                  backgroundColor: "#0F172A",
                  border: "1px solid #334155",
                  color: "#F8FAFC",
                  padding: "6px 10px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: "600",
                  width: `${Math.max(item.word.length * 9 + 18, 45)}px`,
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