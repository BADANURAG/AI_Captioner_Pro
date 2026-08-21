import React, { useState, useRef, useEffect } from "react";
import { Project } from "../types";
import { defaultStyleConfig } from "../presets";
import { rechunkWordsIntoLines } from "../services/captionChunker";

export default function Dashboard({ onOpenProject }: { onOpenProject: (project: Project) => void }) {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("HINGLISH");
  const [isDragging, setIsDragging] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    window.addEventListener("contextmenu", handleContextMenu);

    const saved = localStorage.getItem("captik_projects");
    if (saved) {
      try { setProjects(JSON.parse(saved)); } catch (e) { console.error(e); }
    } else {
      const initial: Project[] = [
        {
          id: "1",
          title: "B roll2",
          videoFileName: "test_video.mp4",
          duration: 32,
          createdAt: "Just now",
          transcript: [],
          lines: [],
          styleConfig: defaultStyleConfig,
        },
      ];
      setProjects(initial);
      localStorage.setItem("captik_projects", JSON.stringify(initial));
    }

    return () => window.removeEventListener("contextmenu", handleContextMenu);
  }, []);

  const saveProjects = (updated: Project[]) => {
    setProjects(updated);
    localStorage.setItem("captik_projects", JSON.stringify(updated));
  };

  const deleteProject = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Delete this project?")) saveProjects(projects.filter((p) => p.id !== id));
  };

  const processUpload = async (file: File) => {
    if (!file.type.startsWith("video/")) return alert("Please upload a valid MP4, MOV or WEBM file.");
    const formData = new FormData();
    formData.append("video", file);
    setLoading(true); setProgress(15); setStatusMessage("Running GPU Whisper AI Pipeline...");

    const interval = setInterval(() => setProgress((p) => (p < 90 ? p + Math.floor(Math.random() * 12) + 5 : p)), 400);

    try {
      const res = await fetch("http://localhost:5000/api/upload-and-transcribe", { method: "POST", body: formData });
      const data = await res.json();
      clearInterval(interval); setProgress(100);

      if (res.ok && data.success) {
        setStatusMessage("Transcription Complete!");
        const generatedLines = rechunkWordsIntoLines(data.transcript || [], {
          maxWordsPerLine: defaultStyleConfig.wordsPerLine,
          minDurationSec: 0.6,
          gapThresholdFrames: 15,
        });

        const newProj: Project = {
          id: Date.now().toString(),
          title: file.name.replace(/\.[^/.]+$/, ""),
          videoFileName: data.videoFileName,
          duration: 30,
          createdAt: "Just now",
          transcript: data.transcript,
          lines: generatedLines,
          styleConfig: defaultStyleConfig,
        };
        saveProjects([newProj, ...projects]);
        onOpenProject(newProj);
      } else alert("Error: " + (data.error || "Failed to transcribe"));
    } catch (err: any) {
      clearInterval(interval);
      alert("Network Error: Ensure node server.js is running.");
    } finally {
      setLoading(false); setProgress(0);
    }
  };

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#0C0D0E", color: "#F4F4F5", display: "flex", fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif", userSelect: "none" }}>
      <input type="file" ref={fileInputRef} accept="video/mp4,video/quicktime,video/webm" style={{ display: "none" }} onChange={(e) => e.target.files?.[0] && processUpload(e.target.files[0])} />

      {/* Left Navigation Bar */}
      <div style={{ width: "240px", borderRight: "1px solid rgba(255, 255, 255, 0.08)", backgroundColor: "#141517", padding: "24px 16px", display: "flex", flexDirection: "column", gap: "24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "0 8px" }}>
          <div style={{ width: "28px", height: "28px", borderRadius: "6px", background: "linear-gradient(135deg, #F59E0B, #D97706)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "900", color: "#000", fontSize: "14px" }}>C</div>
          <span style={{ fontSize: "15px", fontWeight: "800", letterSpacing: "-0.3px", color: "#F4F4F5" }}>Captik Studio</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <button style={{ background: "#1C1D21", color: "#F4F4F5", border: "1px solid rgba(255, 255, 255, 0.06)", padding: "10px 12px", borderRadius: "6px", textAlign: "left", fontWeight: "600", fontSize: "13px", cursor: "pointer", display: "flex", alignItems: "center", gap: "10px" }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
            Projects
          </button>
        </div>
      </div>

      {/* Main Studio Hub Content */}
      <div style={{ flex: 1, padding: "40px 60px", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "24px", fontWeight: "800", letterSpacing: "-0.5px" }}>Projects Workspace</h1>
            <p style={{ margin: "4px 0 0", color: "#A1A1AA", fontSize: "13px" }}>Auto-saving projects directly to browser cache</p>
          </div>
          <button onClick={() => fileInputRef.current?.click()} style={{ background: "#F59E0B", color: "#000", padding: "10px 20px", borderRadius: "6px", fontWeight: "700", fontSize: "13px", cursor: "pointer", border: "none" }}>
            + New Project
          </button>
        </div>

        {/* Video Dropzone */}
        <div
          onClick={() => !loading && fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => { e.preventDefault(); setIsDragging(false); e.dataTransfer.files?.[0] && processUpload(e.dataTransfer.files[0]); }}
          style={{
            marginTop: "28px",
            border: isDragging ? "2px dashed #F59E0B" : "1px dashed rgba(255, 255, 255, 0.16)",
            borderRadius: "12px",
            padding: "40px",
            textAlign: "center",
            backgroundColor: isDragging ? "rgba(245, 158, 11, 0.05)" : "#141517",
            cursor: loading ? "wait" : "pointer",
            transition: "border-color 0.15s ease-out",
          }}
        >
          <div style={{ display: "flex", justifyContent: "center", marginBottom: "12px" }}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#A1A1AA" strokeWidth="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          </div>
          <h3 style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: "700" }}>{loading ? statusMessage : "Drop your video file here or click to browse"}</h3>
          <p style={{ color: "#71717A", fontSize: "12px", margin: 0 }}>MP4, MOV, or WEBM up to 4K resolution</p>

          {loading && (
            <div style={{ width: "50%", height: "4px", backgroundColor: "#1C1D21", borderRadius: "2px", margin: "18px auto 0", overflow: "hidden" }}>
              <div style={{ width: `${progress}%`, height: "100%", backgroundColor: "#F59E0B", transition: "width 0.3s ease-out" }} />
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "center", gap: "6px", marginTop: "20px" }} onClick={(e) => e.stopPropagation()}>
            {["HINDI", "HINGLISH", "ENGLISH", "TAMIL"].map((lang) => (
              <button
                key={lang}
                onClick={() => setSelectedLanguage(lang)}
                style={{
                  padding: "5px 12px", borderRadius: "16px", fontSize: "11px", fontWeight: "700",
                  border: selectedLanguage === lang ? "1px solid #F59E0B" : "1px solid rgba(255, 255, 255, 0.08)",
                  backgroundColor: selectedLanguage === lang ? "rgba(245, 158, 11, 0.12)" : "#1C1D21",
                  color: selectedLanguage === lang ? "#F59E0B" : "#A1A1AA", cursor: "pointer",
                }}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        {/* Saved Projects Gallery */}
        <h3 style={{ marginTop: "40px", fontSize: "16px", fontWeight: "700" }}>Recent Projects ({projects.length})</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "16px", marginTop: "16px" }}>
          {projects.map((p) => (
            <div key={p.id} onClick={() => onOpenProject(p)} style={{ background: "#141517", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "8px", overflow: "hidden", cursor: "pointer", position: "relative" }}>
              <button onClick={(e) => deleteProject(p.id, e)} style={{ position: "absolute", top: "8px", right: "8px", background: "rgba(0,0,0,0.6)", border: "none", color: "#F4F4F5", borderRadius: "4px", width: "22px", height: "22px", cursor: "pointer", zIndex: 10 }}>✕</button>
              <div style={{ height: "120px", background: "#1C1D21", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#71717A" strokeWidth="1.5"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
              </div>
              <div style={{ padding: "12px" }}>
                <div style={{ fontWeight: "700", fontSize: "13px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.title}</div>
                <div style={{ color: "#71717A", fontSize: "11px", marginTop: "2px" }}>{p.createdAt}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}