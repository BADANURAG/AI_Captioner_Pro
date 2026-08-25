import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Project, CaptionLine, WordItem, StyleConfig, VideoClipSegment } from "../types";
import { defaultStyleConfig } from "../presets";
import { rechunkWordsIntoLines } from "../services/captionChunker";
import { autoEmphasizeAllLines } from "../services/autoEmphasisEngine";
import { uploadAndRegisterFont, restoreSavedFonts } from "../services/customFontManager";
import { normalizeTemplateConfig, UniversalTemplateConfig } from "../services/subtitleEngine";
import { recordManualWordCorrection } from "../services/dictionaryStore";
import { extractVideoFrameThumbnail } from "../services/thumbnailGenerator";
import { getCachedAudioPeaks } from "../services/audioCache";
import { fetchOptimizedPeaks } from "../services/workerClient";
import { useOptimizedVideoPlayer } from "../hooks/useOptimizedVideoPlayer";
import { WorkspaceLayout } from "./layout/WorkspaceLayout";
import { VideoCanvasStage, PreviewQuality } from "./canvas/VideoCanvasStage";
import { VideoTrimStudioModal } from "./modals/VideoTrimStudioModal";
import { TextAndEffectsPanel } from "./inspector/TextAndEffectsPanel";
import { TemplatesTab } from "./inspector/TemplatesTab";
import { TranscriptPanel } from "./transcript/TranscriptPanel";
import { Timeline } from "./timeline/Timeline";
import { CaptionTemplate } from "../data/templatesData";
import defaultCaptions from "../captions.json";

export default function EditorWorkspace({
  project,
  transcriptionProgress,
  onTranscriptionProgress,
  onBack,
}: {
  project: Project;
  transcriptionProgress: number;
  onTranscriptionProgress: (progress: number) => void;
  onBack: () => void;
}) {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [projectTitle, setProjectTitle] = useState(project?.title || "Untitled Project");
  
  const [transcript] = useState<WordItem[]>(() => {
    if (project?.transcript && Array.isArray(project.transcript) && project.transcript.length > 0) return project.transcript;
    return Array.isArray(defaultCaptions) && defaultCaptions.length > 0 ? defaultCaptions : [];
  });

  const [lines, setLines] = useState<CaptionLine[]>(() => {
    if (project?.lines && Array.isArray(project.lines) && project.lines.length > 0) {
      return project.lines;
    }
    const initialTranscript = project?.transcript && Array.isArray(project.transcript) && project.transcript.length > 0 ? project.transcript : defaultCaptions;
    const initialLines = rechunkWordsIntoLines(Array.isArray(initialTranscript) ? initialTranscript : [], {
      maxWordsPerLine: project?.styleConfig?.wordsPerLine || 4,
      minDurationSec: 0.8,
      gapThresholdFrames: 15,
    });
    return autoEmphasizeAllLines(initialLines);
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
  const [viewMode, setViewMode] = useState<"LINE" | "WORD">("LINE");
  const [showGrid, setShowGrid] = useState(false);
  const [quality, setQuality] = useState<PreviewQuality>("1080p");
  const [pixelsPerSecond, setPixelsPerSecond] = useState<number>(45);

  // Modals State
  const [isTrimStudioOpen, setIsTrimStudioOpen] = useState(false);
  const [rendering, setRendering] = useState(false);

  // Undo / Redo History Stack
  const [history, setHistory] = useState<StyleConfig[]>([styleConfig]);
  const [historyIdx, setHistoryIdx] = useState(0);

  const [peaks, setPeaks] = useState<Float32Array | null>(null);
  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const [snappingEnabled, setSnappingEnabled] = useState(true);
  const [videoClips, setVideoClips] = useState<VideoClipSegment[]>([]);

  useEffect(() => {
    if (transcriptionProgress < 50 || transcriptionProgress >= 100) return;
    const timer = window.setInterval(() => {
      onTranscriptionProgress(Math.min(100, transcriptionProgress + 5));
    }, 260);
    return () => window.clearInterval(timer);
  }, [transcriptionProgress, onTranscriptionProgress]);

  const stageRef = useRef<HTMLDivElement>(null);
  const hasMountedProjectRef = useRef(false);

  // ── HOOK UP ZERO-RE-RENDER VIDEO ENGINE ──
  const {
    videoRef,
    playheadRef,
    timecodeRef,
    isPlaying,
    duration,
    setDuration,
    activeLineId,
    togglePlay,
    seekTo,
  } = useOptimizedVideoPlayer({ lines, pixelsPerSecond });

  // Theme Initializer
  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("captik_theme", next);
  };

  useEffect(() => {
    const saved = (localStorage.getItem("captik_theme") as "dark" | "light") || "dark";
    setTheme(saved);
    document.documentElement.setAttribute("data-theme", saved);
  }, []);

  useEffect(() => {
    restoreSavedFonts();
  }, []);

  useEffect(() => {
    if (duration > 0 && videoClips.length === 0) {
      setVideoClips([{ id: "clip-main-1", name: projectTitle || "Raw Footage", start: 0, end: duration, thumbnailUrl: thumbnails[0] || "" }]);
    }
  }, [duration, projectTitle, thumbnails, videoClips.length]);

  const videoSourcePath = useMemo(() => {
    const raw = project?.videoFileName || "test_video.mp4";
    if (raw === "test_video.mp4") {
      return "http://localhost:5000/uploads/video_20260727_190534.mp4";
    }
    if (/^(https?:|blob:|data:|\/)/i.test(raw)) return raw;
    if (raw.startsWith("uploads/")) return `http://localhost:5000/${raw}`;
    return `/${raw}`;
  }, [project?.videoFileName]);

  // Extract Cached Audio Peaks and Video Frame Thumbnails
  useEffect(() => {
    let cancelled = false;
    fetchOptimizedPeaks(videoSourcePath, 800)
      .catch(() => getCachedAudioPeaks(videoSourcePath, 800))
      .then((p) => { if (!cancelled) setPeaks(p); });
    
    Promise.all(
      Array.from({ length: 10 }).map((_, i) =>
        extractVideoFrameThumbnail(videoSourcePath, (i / 10) * duration)
      )
    ).then((thumbs) => { if (!cancelled) setThumbnails(thumbs.filter(Boolean)); });
    return () => { cancelled = true; };
  }, [videoSourcePath, duration]);

  const pushHistory = (newConfig: StyleConfig) => {
    const sliced = history.slice(0, historyIdx + 1);
    setHistory([...sliced, newConfig]);
    setHistoryIdx(sliced.length);
  };

  const handleUndo = () => {
    if (historyIdx > 0) {
      const prev = history[historyIdx - 1];
      setHistoryIdx(historyIdx - 1);
      setStyleConfig(prev);
    }
  };

  const handleRedo = () => {
    if (historyIdx < history.length - 1) {
      const next = history[historyIdx + 1];
      setHistoryIdx(historyIdx + 1);
      setStyleConfig(next);
    }
  };

  const updateStyleConfig = (updated: Partial<StyleConfig>) => {
    const merged = { ...styleConfig, ...updated };
    setStyleConfig(merged);
    pushHistory(merged);
  };

  // Auto-Save Project
  useEffect(() => {
    if (!project?.id) return;
    if (!hasMountedProjectRef.current) {
      hasMountedProjectRef.current = true;
      return;
    }
    const saved = localStorage.getItem("captik_projects");
    if (saved) {
      try {
        const list: Project[] = JSON.parse(saved);
        const idx = list.findIndex((p) => p && p.id === project.id);
        if (idx !== -1) {
          list[idx] = { ...list[idx], title: projectTitle, transcript, lines, styleConfig, updatedAt: new Date().toISOString() };
          localStorage.setItem("captik_projects", JSON.stringify(list));
        }
      } catch (e) { console.error(e); }
    }
  }, [projectTitle, transcript, lines, styleConfig, project?.id]);

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    window.addEventListener("contextmenu", handleContextMenu);
    return () => window.removeEventListener("contextmenu", handleContextMenu);
  }, []);

  const handleUpdateLineTiming = useCallback((id: string, newStart: number, newEnd: number) => {
    setLines((prevLines) =>
      prevLines.map((line) => {
        if (!line || line.id !== id) return line;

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

  const handleRechunkCaptions = (maxWords: number, minDuration: number, gapFrames: number) => {
    const newLines = rechunkWordsIntoLines(transcript, {
      maxWordsPerLine: maxWords,
      minDurationSec: minDuration,
      gapThresholdFrames: gapFrames,
    });
    const emphasized = autoEmphasizeAllLines(newLines);
    setLines(emphasized);
  };

  const handleAutoEmphasize = () => {
    const emphasized = autoEmphasizeAllLines(lines);
    setLines(emphasized);
  };

  const splitLineAtPlayhead = () => {
    const curTime = videoRef.current?.currentTime || 0;
    const activeLineIdx = lines.findIndex((l) => curTime >= l.start && curTime <= l.end);
    if (activeLineIdx === -1) return;
    const targetLine = lines[activeLineIdx];
    if (!targetLine || !targetLine.words || targetLine.words.length <= 1) return;

    const splitWordIdx = targetLine.words.findIndex((w) => curTime <= w.end);
    if (splitWordIdx <= 0 || splitWordIdx >= targetLine.words.length) return;

    const firstHalf = targetLine.words.slice(0, splitWordIdx);
    const secondHalf = targetLine.words.slice(splitWordIdx);

    const firstLine: CaptionLine = { id: `l-${Date.now()}-1`, start: firstHalf[0].start, end: firstHalf[firstHalf.length - 1].end, words: firstHalf };
    const secondLine: CaptionLine = { id: `l-${Date.now()}-2`, start: secondHalf[0].start, end: secondHalf[secondHalf.length - 1].end, words: secondHalf };

    const updated = [...lines];
    updated.splice(activeLineIdx, 1, firstLine, secondLine);
    setLines(updated);
  };

  const addLineAtPlayhead = () => {
    const curTime = videoRef.current?.currentTime || 0;
    const newLine: CaptionLine = {
      id: `l-${Date.now()}`,
      start: Number(curTime.toFixed(2)),
      end: Number((curTime + 1.5).toFixed(2)),
      words: [{ id: `w-${Date.now()}`, word: "New Caption", start: Number(curTime.toFixed(2)), end: Number((curTime + 1.5).toFixed(2)) }],
    };
    setLines([...lines, newLine].sort((a, b) => a.start - b.start));
  };

  const deleteActiveLine = () => {
    const curTime = videoRef.current?.currentTime || 0;
    const activeLineIdx = lines.findIndex((l) => curTime >= l.start && curTime <= l.end);
    if (activeLineIdx !== -1) {
      setLines(lines.filter((_, i) => i !== activeLineIdx));
    }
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

  const mergeLineWithAbove = (idx: number) => {
    if (idx <= 0) return;
    const prev = lines[idx - 1];
    const current = lines[idx];
    const merged: CaptionLine = {
      id: `l-${Date.now()}-merged-above`,
      start: prev.start,
      end: current.end,
      words: [...(prev.words || []), ...(current.words || [])],
    };
    const updated = [...lines];
    updated.splice(idx - 1, 2, merged);
    setLines(updated);
  };

  const toggleWordEmphasis = (lineId: string, wordId: string) => {
    setLines(prevLines => prevLines.map(line => {
      if (line.id !== lineId) return line;
      return {
        ...line,
        words: (line.words || []).map(w => w.id === wordId ? { ...w, isEmphasized: !w.isEmphasized } : w)
      };
    }));
  };

  const splitAtWord = (lineId: string, wordId: string) => {
    const lineIdx = lines.findIndex(l => l.id === lineId);
    if (lineIdx === -1) return;
    const line = lines[lineIdx];
    const wIdx = (line.words || []).findIndex(w => w.id === wordId);
    if (wIdx <= 0) return;

    const firstHalf = line.words.slice(0, wIdx);
    const secondHalf = line.words.slice(wIdx);

    const line1: CaptionLine = { id: `l-${Date.now()}-1`, start: firstHalf[0].start, end: firstHalf[firstHalf.length - 1].end, words: firstHalf };
    const line2: CaptionLine = { id: `l-${Date.now()}-2`, start: secondHalf[0].start, end: secondHalf[secondHalf.length - 1].end, words: secondHalf };

    const updated = [...lines];
    updated.splice(lineIdx, 1, line1, line2);
    setLines(updated);
  };

  const handleCustomFontUpload = async (file: File) => {
    try {
      const fontName = await uploadAndRegisterFont(file);
      updateStyleConfig({ fontFamily: fontName });
    } catch (error: unknown) {
      alert(error instanceof Error ? error.message : "Failed to load font.");
    }
  };

  const handleApplyTemplate = (template: CaptionTemplate) => {
    setActiveTemplateId(template.id);
    updateStyleConfig(template.config as Partial<StyleConfig>);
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
      const data = await res.json();
      if (data.success) window.open("http://localhost:5000/download", "_blank");
    } catch {
      alert("Render failed. Ensure server.js is running.");
    } finally {
      setRendering(false);
    }
  };

  const currentActiveLine = useMemo(() => {
    return lines.find((l) => l && l.id === activeLineId) || null;
  }, [lines, activeLineId]);

  const normalizedConfig: UniversalTemplateConfig = useMemo(() => {
    return normalizeTemplateConfig(styleConfig);
  }, [styleConfig]);

  return (
    <>
      {transcriptionProgress >= 50 && transcriptionProgress < 100 && (
        <div style={{ position: "fixed", top: 12, left: "50%", transform: "translateX(-50%)", width: "min(360px, calc(100vw - 32px))", zIndex: 100, padding: "8px 10px", border: "1px solid var(--border-default)", borderRadius: "6px", background: "var(--bg-panel)", boxShadow: "0 8px 24px rgba(0,0,0,0.35)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px", color: "var(--text-secondary)", fontSize: "10px", fontFamily: "monospace" }}>
            <span>Finalizing captions in editor</span>
            <span style={{ color: "var(--accent-amber)", fontWeight: 700 }}>{transcriptionProgress}%</span>
          </div>
          <div style={{ height: "5px", overflow: "hidden", borderRadius: "3px", background: "var(--bg-surface)" }}>
            <div style={{ width: `${transcriptionProgress}%`, height: "100%", background: "var(--accent-amber)" }} />
          </div>
        </div>
      )}
      <WorkspaceLayout
      header={
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: "100%", padding: "0 16px", backgroundColor: "var(--bg-panel)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button onClick={onBack} style={{ background: "var(--bg-surface)", color: "var(--text-secondary)", border: "1px solid var(--border-default)", padding: "5px 10px", borderRadius: "6px", cursor: "pointer", fontSize: "12px", fontWeight: "600", display: "flex", alignItems: "center", gap: "6px" }}>
              ← Hub
            </button>
            <input value={projectTitle} onChange={(e) => setProjectTitle(e.target.value)} style={{ background: "transparent", border: "none", color: "var(--text-primary)", fontSize: "13px", fontWeight: "700", outline: "none" }} />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {/* Preview Quality Selector */}
            <select
              value={quality}
              onChange={(e) => setQuality(e.target.value as PreviewQuality)}
              style={{ backgroundColor: "var(--bg-surface)", border: "1px solid var(--border-default)", color: "var(--text-primary)", padding: "4px 8px", borderRadius: "6px", fontSize: "11px", fontFamily: "monospace", outline: "none", cursor: "pointer" }}
            >
              <option value="source">Source (Native)</option>
              <option value="1080p">1080p</option>
              <option value="720p">720p</option>
              <option value="480p">480p Potato</option>
            </select>

            {/* Aspect Ratio Switcher */}
            <div style={{ display: "flex", gap: "2px", background: "var(--bg-app)", padding: "2px", borderRadius: "6px", border: "1px solid var(--border-default)" }}>
              {(["9:16", "16:9", "1:1", "4:5"] as const).map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => setAspectRatio(ratio)}
                  style={{
                    background: aspectRatio === ratio ? "var(--accent-amber)" : "transparent",
                    color: aspectRatio === ratio ? "#000" : "var(--text-muted)",
                    border: "none", padding: "3px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: "700", cursor: "pointer",
                  }}
                >
                  {ratio}
                </button>
              ))}
            </div>

            {/* Dark / Light Theme Toggle */}
            <button
              onClick={toggleTheme}
              style={{ padding: "5px 8px", borderRadius: "6px", backgroundColor: "var(--bg-surface)", border: "1px solid var(--border-default)", color: "var(--text-secondary)", cursor: "pointer" }}
              title={`Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`}
            >
              {theme === "dark" ? "☀️" : "🌙"}
            </button>
          </div>

          <button onClick={handleExport} disabled={rendering} style={{ background: "var(--accent-amber)", color: "#000", border: "none", padding: "6px 16px", borderRadius: "6px", fontWeight: "700", cursor: "pointer", fontSize: "12px" }}>
            {rendering ? "Rendering..." : "Export Video"}
          </button>
        </div>
      }
      leftPanel={
        <TranscriptPanel
          lines={lines}
          activeLineId={activeLineId}
          onSelectLine={(id) => {
            const target = lines.find((l) => l && l.id === id);
            if (target) seekTo(target.start);
          }}
          onUpdateLineText={(lineId, newText) => {
            setLines(prev => prev.map(l => {
              if (l.id !== lineId) return l;
              
              const origFirstWord = l.words[0]?.word || "";
              const newFirstWord = newText.split(" ")[0] || "";
              if (origFirstWord && newFirstWord) {
                recordManualWordCorrection(origFirstWord, newFirstWord);
              }

              const words = newText.split(" ").map((w, idx) => ({
                id: l.words[idx]?.id || `w-${idx}`,
                word: w,
                text: w,
                start: l.words[idx]?.start || l.start,
                end: l.words[idx]?.end || l.end,
              }));
              return { ...l, words };
            }));
          }}
          onToggleWordEmphasis={toggleWordEmphasis}
          onSplitAtWord={splitAtWord}
          onMergeWithBelow={mergeLineWithNext}
          onMergeWithAbove={mergeLineWithAbove}
          onRechunkCaptions={handleRechunkCaptions}
          onAutoEmphasize={handleAutoEmphasize}
          canUndo={historyIdx > 0}
          canRedo={historyIdx < history.length - 1}
          onUndo={handleUndo}
          onRedo={handleRedo}
        />
      }
      centerStage={
        <VideoCanvasStage
          videoUrl={videoSourcePath}
          videoRef={videoRef}
          activeLine={currentActiveLine}
          currentTime={videoRef.current?.currentTime || 0}
          duration={duration}
          isPlaying={isPlaying}
          config={normalizedConfig}
          showGrid={showGrid}
          aspectRatio={aspectRatio}
          quality={quality}
          onTogglePlay={togglePlay}
          onSeek={seekTo}
          onToggleGrid={() => setShowGrid(!showGrid)}
          onOpenTrimStudio={() => setIsTrimStudioOpen(true)}
          onQualityChange={setQuality}
          stageRef={stageRef}
          onLoadedMetadata={(d) => setDuration(d)}
          onEnded={() => togglePlay()}
        />
      }
      rightPanel={
        <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", borderBottom: "1px solid var(--border-subtle)" }}>
            <button onClick={() => setActiveRightTab("templates")} style={{ flex: 1, padding: "10px", background: activeRightTab === "templates" ? "var(--bg-surface)" : "transparent", color: activeRightTab === "templates" ? "var(--accent-amber)" : "var(--text-secondary)", border: "none", borderBottom: activeRightTab === "templates" ? "2px solid var(--accent-amber)" : "none", fontWeight: "700", fontSize: "12px", cursor: "pointer" }}>Templates</button>
            <button onClick={() => setActiveRightTab("text")} style={{ flex: 1, padding: "10px", background: activeRightTab === "text" ? "var(--bg-surface)" : "transparent", color: activeRightTab === "text" ? "var(--accent-amber)" : "var(--text-secondary)", border: "none", borderBottom: activeRightTab === "text" ? "2px solid var(--accent-amber)" : "none", fontWeight: "700", fontSize: "12px", cursor: "pointer" }}>Text & Effects</button>
          </div>

          <div style={{ flex: 1, overflowY: "auto" }}>
            {activeRightTab === "templates" ? (
              <TemplatesTab
                activeTemplateId={activeTemplateId}
                currentConfig={normalizedConfig}
                onApplyTemplate={handleApplyTemplate}
                onUpdateActiveConfig={(updated) => updateStyleConfig(updated)}
                onRemoveStyle={() => updateStyleConfig({ ...defaultStyleConfig })}
                onSaveCustomPreset={handleSaveCustomPreset}
                customPresets={customPresets}
              />
            ) : (
              <TextAndEffectsPanel
                config={normalizedConfig}
                onChange={(updated) => updateStyleConfig(updated)}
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
          videoClips={videoClips}
          peaks={peaks}
          playheadTime={videoRef.current?.currentTime || 0}
          totalDuration={duration}
          pixelsPerSecond={pixelsPerSecond}
          viewMode={viewMode}
          snappingEnabled={snappingEnabled}
          isLightMode={theme === "light"}
          canUndo={historyIdx > 0}
          canRedo={historyIdx < history.length - 1}
          isPlaying={isPlaying}
          playheadRef={playheadRef}
          timecodeRef={timecodeRef}
          onTogglePlay={togglePlay}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onDeleteSelected={deleteActiveLine}
          onToggleSnapping={() => setSnappingEnabled(!snappingEnabled)}
          onToggleTrackMode={setViewMode}
          onSeek={seekTo}
          onSelectCaption={(id) => {
            const target = lines.find((l) => l && l.id === id);
            if (target) seekTo(target.start);
          }}
          onUpdateCaptionTiming={handleUpdateLineTiming}
          onZoomChange={setPixelsPerSecond}
          onSplitAtPlayhead={splitLineAtPlayhead}
          onAddLineAtPlayhead={addLineAtPlayhead}
        />
      }
      />
      <VideoTrimStudioModal
        isOpen={isTrimStudioOpen}
        videoDuration={duration}
        thumbnails={thumbnails}
        existingCaptions={lines}
        clips={videoClips}
        onClose={() => setIsTrimStudioOpen(false)}
        onSaveTrimmedVideo={(updatedClips, updatedCaptions) => {
          setVideoClips(updatedClips);
          setLines(updatedCaptions);
        }}
      />
    </>
  );
}