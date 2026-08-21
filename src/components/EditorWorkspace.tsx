import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { PlayerRef } from "@remotion/player";
import { Project, CaptionLine, WordItem, StyleConfig } from "../types";
import { defaultStyleConfig } from "../presets";
import { generateWaveformPeaks } from "../services/audioWaveform";
import { rechunkWordsIntoLines } from "../services/captionChunker";
import { uploadAndRegisterFont, restoreSavedFonts } from "../services/customFontManager";
import { normalizeTemplateConfig, UniversalTemplateConfig } from "../services/subtitleEngine";
import { WorkspaceLayout } from "./layout/WorkspaceLayout";
import { VideoCanvasStage, PreviewQuality } from "./canvas/VideoCanvasStage";
import { TextAndEffectsPanel } from "./inspector/TextAndEffectsPanel";
import { TemplatesTab } from "./inspector/TemplatesTab";
import { Timeline } from "./timeline/Timeline";
import { CaptionTemplate } from "../data/templatesData";
import defaultCaptions from "../captions.json";

export default function EditorWorkspace({ project, onBack }: { project: Project; onBack: () => void; }) {
  const [projectTitle, setProjectTitle] = useState(project?.title || "Untitled Project");
  
  const [transcript] = useState<WordItem[]>(() => {
    if (project?.transcript && project.transcript.length > 0) return project.transcript;
    return defaultCaptions && defaultCaptions.length > 0 ? defaultCaptions : [];
  });

  const [lines, setLines] = useState<CaptionLine[]>(() => {
    if (project?.lines && project.lines.length > 0) return project.lines;
    const initialTranscript = project?.transcript && project.transcript.length > 0 ? project.transcript : defaultCaptions;
    return rechunkWordsIntoLines(initialTranscript || [], {
      maxWordsPerLine: project?.styleConfig?.wordsPerLine || 3,
      minDurationSec: 0.6,
      gapThresholdFrames: 15,
    });
  });

  const [styleConfig, setStyleConfig] = useState<StyleConfig>(() => ({
    ...defaultStyleConfig,
    ...(project?.styleConfig || {}),
  }));

  const [activeTemplateId, setActiveTemplateId] = useState<string | null>("captik-shadow");

  const [customPresets, setCustomPresets] = useState<CaptionTemplate[]>(() => {
    const saved = localStorage.getItem("captik_custom_presets");
    if (saved) {
      try { return JSON.parse(saved); } catch { return []; }
    }
    return [];
  });
  
  const [activeRightTab, setActiveRightTab] = useState<"templates" | "text">("templates");
  const [aspectRatio, setAspectRatio] = useState<"9:16" | "16:9" | "1:1" | "4:5">("9:16");
  const [showGrid, setShowGrid] = useState(false);
  const [quality, setQuality] = useState<PreviewQuality>("source");

  const [history, setHistory] = useState<StyleConfig[]>([styleConfig]);
  const [historyIdx, setHistoryIdx] = useState(0);

  const [snappingEnabled, setSnappingEnabled] = useState(true);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [pixelsPerSecond, setPixelsPerSecond] = useState(50);
  const [rendering, setRendering] = useState(false);
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>([]);

  const [isRightDraggingCaption, setIsRightDraggingCaption] = useState(false);

  const playerRef = useRef<PlayerRef>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const nativeVideoRef = useRef<HTMLVideoElement>(null);

  const lastWord = transcript[transcript.length - 1];
  const totalFrames = Math.max(Math.ceil((lastWord?.end || 10) * 30) + 30, 90);
  const totalSeconds = totalFrames / 30;
  const currentSeconds = currentFrame / 30;

  useEffect(() => {
    restoreSavedFonts();
  }, []);

  useEffect(() => {
    const videoUrl = project?.videoFileName ? `/public/${project.videoFileName}` : "/test_video.mp4";
    generateWaveformPeaks(videoUrl, 600).then(setWaveformPeaks);
  }, [project?.videoFileName]);

  const pushHistory = (newConfig: StyleConfig) => {
    const sliced = history.slice(0, historyIdx + 1);
    setHistory([...sliced, newConfig]);
    setHistoryIdx(sliced.length);
  };

  const updateStyleConfig = (updated: Partial<StyleConfig>) => {
    const merged = { ...styleConfig, ...updated };
    setStyleConfig(merged);
    pushHistory(merged);
  };

  useEffect(() => {
    if (!project?.id) return;
    const saved = localStorage.getItem("captik_projects");
    if (saved) {
      try {
        const list: Project[] = JSON.parse(saved);
        const idx = list.findIndex((p) => p.id === project.id);
        if (idx !== -1) {
          list[idx] = { ...list[idx], title: projectTitle, transcript, lines, styleConfig };
          localStorage.setItem("captik_projects", JSON.stringify(list));
        }
      } catch (e) { console.error(e); }
    }
  }, [projectTitle, transcript, lines, styleConfig, project?.id]);

  useEffect(() => {
    const { current } = playerRef;
    if (!current) return;
    const onFrameUpdate = (e: any) => setCurrentFrame(e.detail.frame);
    const onPlay = () => {};
    const onPause = () => {};
    current.addEventListener("frameupdate", onFrameUpdate);
    current.addEventListener("play", onPlay);
    current.addEventListener("pause", onPause);
    return () => {
      current.removeEventListener("frameupdate", onFrameUpdate);
      current.removeEventListener("play", onPlay);
      current.removeEventListener("pause", onPause);
    };
  }, []);

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    window.addEventListener("contextmenu", handleContextMenu);
    return () => window.removeEventListener("contextmenu", handleContextMenu);
  }, []);

  const seekToSeconds = useCallback((sec: number) => {
    if (!playerRef.current) return;
    const frame = Math.max(0, Math.min(totalFrames - 1, Math.round(sec * 30)));
    playerRef.current.seekTo(frame);
    setCurrentFrame(frame);
  }, [totalFrames]);

  const handleStageMouseDown = (e: React.MouseEvent) => {
    if (e.button === 2) {
      e.preventDefault();
      setIsRightDraggingCaption(true);
    }
  };

  useEffect(() => {
    if (!isRightDraggingCaption) return;
    const onMouseMove = (e: MouseEvent) => {
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      const x = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(10, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
      updateStyleConfig({ positionX: Math.round(x), positionY: Math.round(y) });
    };

    const onMouseUp = () => setIsRightDraggingCaption(false);

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [isRightDraggingCaption]);

  const handleUpdateLineTiming = useCallback((id: string, newStart: number, newEnd: number) => {
    setLines((prevLines) =>
      prevLines.map((line) => {
        if (line.id !== id) return line;

        const origDuration = Math.max(0.01, line.end - line.start);
        const newDuration = Math.max(0.01, newEnd - newStart);
        const scale = newDuration / origDuration;

        const updatedWords = (line.words || []).map((w) => ({
          ...w,
          start: Number((newStart + (w.start - line.start) * scale).toFixed(3)),
          end: Number((newStart + (w.end - line.start) * scale).toFixed(3)),
        }));

        return { ...line, start: newStart, end: newEnd, words: updatedWords };
      })
    );
  }, []);

  const handleRechunk = () => {
    const newLines = rechunkWordsIntoLines(transcript, {
      maxWordsPerLine: 3,
      minDurationSec: 0.6,
      gapThresholdFrames: 15,
    });
    setLines(newLines);
  };

  const mergeLineWithNext = (idx: number) => {
    if (idx >= lines.length - 1) return;
    const current = lines[idx];
    const next = lines[idx + 1];
    const merged: CaptionLine = {
      id: `l-${Date.now()}-merged`,
      start: current.start,
      end: next.end,
      words: [...(current.words || []), ...(next.words || [])],
    };
    const updated = [...lines];
    updated.splice(idx, 2, merged);
    setLines(updated);
  };

  const deleteLine = (idx: number) => {
    setLines(lines.filter((_, i) => i !== idx));
  };

  const handleCustomFontUpload = async (file: File) => {
    try {
      const fontName = await uploadAndRegisterFont(file);
      updateStyleConfig({ fontFamily: fontName });
    } catch (err: any) {
      alert(err.message || "Failed to load font.");
    }
  };

  const handleApplyTemplate = (template: CaptionTemplate) => {
    setActiveTemplateId(template.id);
    updateStyleConfig(template.config);
  };

  const handleSaveCustomPreset = (presetName: string) => {
    const newPreset: CaptionTemplate = {
      id: `custom-${Date.now()}`,
      name: presetName,
      category: "custom",
      description: "User saved preset",
      config: { ...styleConfig },
    };
    const updated = [newPreset, ...customPresets];
    setCustomPresets(updated);
    localStorage.setItem("captik_custom_presets", JSON.stringify(updated));
    setActiveTemplateId(newPreset.id);
  };

  const handleExport = async () => {
    setRendering(true);
    try {
      const res = await fetch("http://localhost:5000/api/render-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript,
          lines,
          styleConfig,
          videoFileName: project?.videoFileName || "test_video.mp4",
          exportTitle: projectTitle,
        }),
      });
      const data = (await res.json()) as { success?: boolean };
      if (data.success) window.open("http://localhost:5000/download", "_blank");
    } catch {
      alert("Render failed. Ensure server.js is running.");
    } finally {
      setRendering(false);
    }
  };

  const activeLine = useMemo(() => {
    return lines.find((l) => currentSeconds >= l.start && currentSeconds <= l.end) || null;
  }, [lines, currentSeconds]);

  const normalizedConfig: UniversalTemplateConfig = useMemo(() => {
    return normalizeTemplateConfig(styleConfig);
  }, [styleConfig]);

  return (
    <WorkspaceLayout
      header={
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: "100%", padding: "0 16px", backgroundColor: "#141517" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button onClick={onBack} style={{ background: "#1C1D21", color: "#F4F4F5", border: "1px solid rgba(255, 255, 255, 0.08)", padding: "5px 10px", borderRadius: "6px", cursor: "pointer", fontSize: "12px", fontWeight: "600", display: "flex", alignItems: "center", gap: "6px" }}>
              ← Hub
            </button>
            <input value={projectTitle} onChange={(e) => setProjectTitle(e.target.value)} style={{ background: "transparent", border: "none", color: "#F4F4F5", fontSize: "13px", fontWeight: "700", outline: "none" }} />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ display: "flex", gap: "2px", background: "#0C0D0E", padding: "2px", borderRadius: "6px", border: "1px solid rgba(255, 255, 255, 0.06)" }}>
              {(["9:16", "16:9", "1:1", "4:5"] as const).map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => setAspectRatio(ratio)}
                  style={{
                    background: aspectRatio === ratio ? "#F59E0B" : "transparent",
                    color: aspectRatio === ratio ? "#000" : "#A1A1AA",
                    border: "none", padding: "3px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: "700", cursor: "pointer",
                  }}
                >
                  {ratio}
                </button>
              ))}
            </div>

            <button onClick={() => setShowGrid(!showGrid)} style={{ background: showGrid ? "rgba(245, 158, 11, 0.15)" : "#1C1D21", color: showGrid ? "#F59E0B" : "#A1A1AA", border: "1px solid rgba(255, 255, 255, 0.08)", padding: "4px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: "600", cursor: "pointer" }}>
              Grid
            </button>
          </div>

          <button onClick={handleExport} disabled={rendering} style={{ background: "#F59E0B", color: "#000", border: "none", padding: "6px 16px", borderRadius: "6px", fontWeight: "700", cursor: "pointer", fontSize: "12px" }}>
            {rendering ? "Rendering..." : "Export Video"}
          </button>
        </div>
      }
      leftPanel={
        <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "12px", height: "100%", overflowY: "auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: "800", color: "#71717A", letterSpacing: "0.5px" }}>TRANSCRIPT ({lines.length} LINES)</span>
            <button onClick={handleRechunk} style={{ background: "#1C1D21", border: "1px solid rgba(255,255,255,0.08)", color: "#A1A1AA", padding: "3px 6px", borderRadius: "4px", cursor: "pointer", fontSize: "10px" }}>
              Re-chunk
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {lines.map((line, lIdx) => {
              const isLineActive = currentSeconds >= line.start && currentSeconds <= line.end;
              return (
                <div key={line.id || lIdx} onClick={() => seekToSeconds(line.start)} style={{ background: isLineActive ? "#1C1D21" : "#141517", border: isLineActive ? "1px solid #F59E0B" : "1px solid rgba(255,255,255,0.06)", borderRadius: "6px", padding: "8px", cursor: "pointer" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "9px", color: "#71717A", marginBottom: "6px" }}>
                    <span>Line {lIdx + 1} ({line.start.toFixed(1)}s - {line.end.toFixed(1)}s)</span>
                    <div style={{ display: "flex", gap: "4px" }}>
                      <button onClick={(e) => { e.stopPropagation(); mergeLineWithNext(lIdx); }} style={{ background: "transparent", border: "none", color: "#A1A1AA", cursor: "pointer", fontSize: "9px" }}>Merge ↓</button>
                      <button onClick={(e) => { e.stopPropagation(); deleteLine(lIdx); }} style={{ background: "transparent", border: "none", color: "#EF4444", cursor: "pointer", fontSize: "9px" }}>✕</button>
                    </div>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                    {(line.words || []).map((w, wIdx) => (
                      <input
                        key={wIdx}
                        value={w.word || w.text || ""}
                        onChange={(e) => {
                          const updatedWords = [...line.words];
                          updatedWords[wIdx].word = e.target.value;
                          const updatedLines = [...lines];
                          updatedLines[lIdx].words = updatedWords;
                          setLines(updatedLines);
                        }}
                        style={{ background: "#0C0D0E", border: "1px solid rgba(255,255,255,0.08)", color: "#F4F4F5", fontSize: "11px", borderRadius: "4px", padding: "2px 6px", width: `${Math.max((w.word || w.text || "").length * 8 + 12, 28)}px`, textAlign: "center" }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      }
      centerStage={
        <VideoCanvasStage
          videoUrl={project?.videoFileName ? `/public/${project.videoFileName}` : "/test_video.mp4"}
          videoRef={nativeVideoRef}
          activeLine={activeLine}
          currentTime={currentSeconds}
          config={normalizedConfig}
          showGrid={showGrid}
          aspectRatio={aspectRatio}
          quality={quality}
          onQualityChange={setQuality}
          onMouseDownStage={handleStageMouseDown}
          stageRef={stageRef}
        />
      }
      rightPanel={
        <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
            <button onClick={() => setActiveRightTab("templates")} style={{ flex: 1, padding: "10px", background: activeRightTab === "templates" ? "#1C1D21" : "transparent", color: activeRightTab === "templates" ? "#F59E0B" : "#A1A1AA", border: "none", borderBottom: activeRightTab === "templates" ? "2px solid #F59E0B" : "none", fontWeight: "700", fontSize: "12px", cursor: "pointer" }}>Templates</button>
            <button onClick={() => setActiveRightTab("text")} style={{ flex: 1, padding: "10px", background: activeRightTab === "text" ? "#1C1D21" : "transparent", color: activeRightTab === "text" ? "#F59E0B" : "#A1A1AA", border: "none", borderBottom: activeRightTab === "text" ? "2px solid #F59E0B" : "none", fontWeight: "700", fontSize: "12px", cursor: "pointer" }}>Text & Effects</button>
          </div>

          <div style={{ flex: 1, overflowY: "auto" }}>
            {activeRightTab === "templates" ? (
              <TemplatesTab
                activeTemplateId={activeTemplateId}
                currentConfig={normalizedConfig}
                onApplyTemplate={handleApplyTemplate}
                onUpdateActiveConfig={(updated: Partial<StyleConfig>) => updateStyleConfig(updated)}
                onRemoveStyle={() => updateStyleConfig({ ...defaultStyleConfig })}
                onSaveCustomPreset={handleSaveCustomPreset}
                customPresets={customPresets}
              />
            ) : (
              <TextAndEffectsPanel
                config={normalizedConfig}
                onChange={(updated: Partial<StyleConfig>) => updateStyleConfig(updated)}
                onUploadCustomFont={handleCustomFontUpload}
              />
            )}
          </div>
        </div>
      }
      timeline={
        <Timeline
          lines={lines}
          transcript={transcript}
          playheadTime={currentSeconds}
          totalDuration={totalSeconds}
          pixelsPerSecond={pixelsPerSecond}
          viewMode={"LINE"}
          snappingEnabled={snappingEnabled}
          waveformPeaks={waveformPeaks}
          onToggleSnapping={() => setSnappingEnabled(!snappingEnabled)}
          onSeek={seekToSeconds}
          onSelectCaption={(id) => {
            const target = lines.find((l) => l.id === id);
            if (target) seekToSeconds(target.start);
          }}
          onUpdateCaptionTiming={handleUpdateLineTiming}
          onZoomChange={setPixelsPerSecond}
        />
      }
    />
  );
}