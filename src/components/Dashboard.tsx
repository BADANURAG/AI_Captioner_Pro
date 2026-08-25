import React, { useState, useRef, useEffect } from "react";
import { Project } from "../types";
import { defaultStyleConfig } from "../presets";
import { rechunkWordsIntoLines } from "../services/captionChunker";
import { autoEmphasizeAllLines } from "../services/autoEmphasisEngine";
import { applyLearnedCorrectionsToLines } from "../services/dictionaryStore";
import { TranscriptionProgressModal } from "./modals/TranscriptionProgressModal";
import { SettingsPage } from "./SettingsPage";

export default function Dashboard({
  onOpenProject,
  transcriptionProgress,
  onTranscriptionProgress,
}: {
  onOpenProject: (project: Project, initialProgress?: number) => void;
  transcriptionProgress: number;
  onTranscriptionProgress: (progress: number) => void;
}) {
  const formatProjectDate = (value: string | undefined, fallback: string) => {
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime())
      ? date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
      : fallback;
  };
  const [activeTab, setActiveTab] = useState<"projects" | "settings">("projects");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("HINGLISH");
  const [isDragging, setIsDragging] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Theme Sync
  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("captik_theme", next);
  };

  useEffect(() => {
    const savedTheme = (localStorage.getItem("captik_theme") as "dark" | "light") || "dark";
    setTheme(savedTheme);
    document.documentElement.setAttribute("data-theme", savedTheme);
  }, []);

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    window.addEventListener("contextmenu", handleContextMenu);

    const saved = localStorage.getItem("captik_projects");
    if (saved) {
      try {
        const storedProjects = JSON.parse(saved) as Project[];
        const migratedProjects = storedProjects.map((project) => ({
          ...project,
          createdAt: new Date(project.createdAt).toString() === "Invalid Date" ? new Date().toISOString() : project.createdAt,
          updatedAt: project.updatedAt || project.createdAt,
        }));
        setProjects(migratedProjects);
        localStorage.setItem("captik_projects", JSON.stringify(migratedProjects));
      } catch (e) { console.error(e); }
    } else {
      const initial: Project[] = [
        {
          id: "1",
          title: "B roll2",
          videoFileName: "test_video.mp4",
          duration: 33.7,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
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
    const jobId = `transcription-${Date.now()}`;
    formData.append("jobId", jobId);
    setIsTranscribing(true);
    onTranscriptionProgress(0);
    let displayedProgress = 0;
    const progressEvents = new EventSource(`http://localhost:5000/api/progress/${jobId}`);
    progressEvents.onmessage = (event) => {
      try {
        const update = JSON.parse(event.data) as { progress?: number };
        if (typeof update.progress === "number") {
          displayedProgress = Math.min(48, Math.max(displayedProgress, Math.floor(update.progress / 2)));
          onTranscriptionProgress(displayedProgress);
        }
      } catch {
        // Ignore malformed progress events; the request result remains authoritative.
      }
    };
    const progressTimer = window.setInterval(() => {
      displayedProgress = Math.min(48, displayedProgress + 2);
      onTranscriptionProgress(displayedProgress);
    }, 350);

    try {
      const res = await fetch("http://localhost:5000/api/upload-and-transcribe", { method: "POST", body: formData });
      const data = await res.json();

      if (res.ok && data.success) {
        let generatedLines = rechunkWordsIntoLines(data.transcript || [], {
          maxWordsPerLine: defaultStyleConfig.wordsPerLine,
          minDurationSec: 0.6,
          gapThresholdFrames: 15,
        });

        generatedLines = applyLearnedCorrectionsToLines(generatedLines);
        generatedLines = autoEmphasizeAllLines(generatedLines);

        const newProj: Project = {
          id: Date.now().toString(),
          title: file.name.replace(/\.[^/.]+$/, ""),
          videoFileName: data.videoFileName,
          duration: 30,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          transcript: data.transcript,
          lines: generatedLines,
          styleConfig: defaultStyleConfig,
        };
        
        saveProjects([newProj, ...projects]);
        window.clearInterval(progressTimer);
        progressEvents.close();
        onTranscriptionProgress(50);
        onOpenProject(newProj, 50);
      } else {
        window.clearInterval(progressTimer);
        progressEvents.close();
        setIsTranscribing(false);
        onTranscriptionProgress(0);
        alert("Error: " + (data.error || "Failed to transcribe"));
      }
    } catch {
      window.clearInterval(progressTimer);
      progressEvents.close();
      setIsTranscribing(false);
      onTranscriptionProgress(0);
      alert("Network Error: Ensure node server.js is running.");
    }
  };

  const handleModalComplete = () => {
    setIsTranscribing(false);
  };

  if (activeTab === "settings") {
    return <SettingsPage onBackToHome={() => setActiveTab("projects")} />;
  }

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--bg-app)", color: "var(--text-primary)", display: "flex", fontFamily: "Inter, sans-serif", userSelect: "none" }}>
      <input type="file" ref={fileInputRef} accept="video/mp4,video/quicktime,video/webm" style={{ display: "none" }} onChange={(e) => e.target.files?.[0] && processUpload(e.target.files[0])} />

      {/* ── LEFT NAVIGATION SIDEBAR ── */}
      <aside style={{ width: "240px", borderRight: "1px solid var(--border-subtle)", backgroundColor: "var(--bg-panel)", padding: "24px 16px", display: "flex", flexDirection: "column", justifyContent: "space-between", flexShrink: 0 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Brand */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "0 8px" }}>
            <div style={{ width: "28px", height: "28px", borderRadius: "6px", background: "var(--accent-amber)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "900", color: "#000", fontSize: "14px" }}>C</div>
            <span style={{ fontSize: "15px", fontWeight: "800", letterSpacing: "-0.3px", color: "var(--text-primary)" }}>Captik Studio</span>
          </div>

          {/* Navigation Links */}
          <nav style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <button
              onClick={() => setActiveTab("projects")}
              style={{
                background: activeTab === "projects" ? "rgba(245, 158, 11, 0.15)" : "transparent",
                color: activeTab === "projects" ? "var(--accent-amber)" : "var(--text-secondary)",
                border: "none",
                padding: "10px 12px",
                borderRadius: "6px",
                textAlign: "left",
                fontWeight: "700",
                fontSize: "12px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
              Projects
            </button>

            <button
              onClick={() => setActiveTab("settings")}
              style={{
                background: "transparent",
                color: "var(--text-secondary)",
                border: "none",
                padding: "10px 12px",
                borderRadius: "6px",
                textAlign: "left",
                fontWeight: "600",
                fontSize: "12px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
              Settings
            </button>
          </nav>
        </div>

        {/* Sidebar Footer Theme Mode */}
        <div style={{ paddingTop: "14px", borderTop: "1px solid var(--border-subtle)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 8px" }}>
          <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600" }}>Theme</span>
          <button
            onClick={toggleTheme}
            style={{ padding: "4px 8px", borderRadius: "6px", backgroundColor: "var(--bg-surface)", border: "1px solid var(--border-default)", color: "var(--text-secondary)", cursor: "pointer", fontSize: "11px" }}
          >
            {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
          </button>
        </div>
      </aside>

      {/* ── MAIN WORKSPACE CONTENT ── */}
      <main style={{ flex: 1, padding: "40px 60px", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "22px", fontWeight: "800", color: "var(--text-primary)" }}>Projects Workspace</h1>
            <p style={{ margin: "4px 0 0", color: "var(--text-muted)", fontSize: "12px" }}>Auto-saving projects directly to browser cache</p>
          </div>
          <button onClick={() => fileInputRef.current?.click()} style={{ background: "var(--accent-amber)", color: "#000", padding: "10px 20px", borderRadius: "6px", fontWeight: "700", fontSize: "12px", cursor: "pointer", border: "none" }}>
            + New Project
          </button>
        </div>

        {/* Video Dropzone */}
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) processUpload(file);
          }}
          style={{
            marginTop: "24px",
            border: isDragging ? "2px dashed var(--accent-amber)" : "1px dashed var(--border-default)",
            borderRadius: "12px",
            padding: "40px",
            textAlign: "center",
            backgroundColor: isDragging ? "rgba(245, 158, 11, 0.05)" : "var(--bg-panel)",
            cursor: "pointer",
          }}
        >
          <div style={{ display: "flex", justifyContent: "center", marginBottom: "12px" }}>
            <div style={{ width: "44px", height: "44px", borderRadius: "50%", backgroundColor: "rgba(245, 158, 11, 0.12)", border: "1px solid rgba(245, 158, 11, 0.3)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--accent-amber)" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            </div>
          </div>
          <h3 style={{ margin: "0 0 4px", fontSize: "15px", fontWeight: "700", color: "var(--text-primary)" }}>Drop video file here or click to browse</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "12px", margin: 0 }}>MP4, MOV, or WEBM up to 4K resolution</p>

          <div style={{ display: "flex", justifyContent: "center", gap: "6px", marginTop: "20px" }} onClick={(e) => e.stopPropagation()}>
            {["HINDI", "HINGLISH", "ENGLISH", "TAMIL"].map((lang) => (
              <button
                key={lang}
                onClick={() => setSelectedLanguage(lang)}
                style={{
                  padding: "5px 12px", borderRadius: "16px", fontSize: "10px", fontWeight: "700",
                  border: selectedLanguage === lang ? "1px solid var(--accent-amber)" : "1px solid var(--border-default)",
                  backgroundColor: selectedLanguage === lang ? "var(--accent-amber)" : "var(--bg-surface)",
                  color: selectedLanguage === lang ? "#000" : "var(--text-secondary)", cursor: "pointer",
                }}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        {/* ── RECENT PROJECTS GRID WITH LIVE THUMBNAILS ── */}
        <h3 style={{ marginTop: "40px", fontSize: "15px", fontWeight: "700", color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "8px" }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--accent-amber)" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          Recent Projects ({projects.length})
        </h3>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: "16px", marginTop: "14px" }}>
          {projects.map((p) => (
            <div
              key={p.id}
              onClick={() => onOpenProject(p)}
              style={{
                background: "var(--bg-panel)",
                border: "1px solid var(--border-subtle)",
                borderRadius: "10px",
                overflow: "hidden",
                cursor: "pointer",
                position: "relative",
                display: "flex",
                flexDirection: "column",
                boxShadow: "0 8px 20px rgba(0,0,0,0.4)",
              }}
            >
              <button
                onClick={(e) => deleteProject(p.id, e)}
                style={{ position: "absolute", top: "8px", right: "8px", background: "rgba(0,0,0,0.6)", border: "none", color: "#F4F4F5", borderRadius: "4px", width: "22px", height: "22px", cursor: "pointer", zIndex: 10 }}
                title="Delete Project"
              >
                ✕
              </button>

              {/* Video Thumbnail Viewport */}
              <div style={{ height: "140px", background: "#000", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" }}>
                <video
                  src={p.videoFileName ? (p.videoFileName.startsWith("/") ? p.videoFileName : `/${p.videoFileName}`) : "/test_video.mp4"}
                  style={{ width: "100%", height: "100%", pointerEvents: "none" }}
                  className="object-cover"
                  preload="metadata"
                />
                <div style={{ position: "absolute", bottom: "6px", left: "6px", backgroundColor: "rgba(0,0,0,0.75)", color: "#FFF", fontSize: "9px", fontFamily: "monospace", padding: "1px 5px", borderRadius: "3px" }}>
                  9:16
                </div>
              </div>

              {/* Card Details */}
              <div style={{ padding: "12px", display: "flex", flexDirection: "column", gap: "4px", backgroundColor: "var(--bg-surface)" }}>
                <div style={{ fontWeight: "700", fontSize: "13px", color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {p.title}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)", fontSize: "10px", fontFamily: "monospace" }}>
                  <span>Created {formatProjectDate(p.createdAt, "Unknown date")}</span>
                  <span>Edited {formatProjectDate(p.updatedAt, formatProjectDate(p.createdAt, "Unknown date"))}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Multi-Stage Transcription Modal */}
      <TranscriptionProgressModal
        isOpen={isTranscribing}
        progress={transcriptionProgress}
        onComplete={handleModalComplete}
      />
    </div>
  );
}