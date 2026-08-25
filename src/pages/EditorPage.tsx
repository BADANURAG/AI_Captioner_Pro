import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { ArrowLeft, Download, Settings2, Sun, Moon, Zap, Check } from 'lucide-react';
import { CanvasVideoHUD } from '../components/canvas/CanvasVideoHUD';
import { VideoTrimStudioModal } from '../components/modals/VideoTrimStudioModal';
import { TranscriptionProgressModal } from '../components/modals/TranscriptionProgressModal';
import { WaveformTrack } from '../components/timeline/WaveformTrack';
import { autoEmphasizeAllLines } from '../services/autoEmphasisEngine';
import { generateWaveformPeaks } from '../services/audioWaveform';
import { CaptionLine } from '../types';

export const EditorPage: React.FC = () => {
  // ── 1. CORE WORKSPACE STATE ──
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [projectTitle, setProjectTitle] = useState('B roll2');
  const [videoUrl] = useState<string>(
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
  );
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(33.71);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '16:9' | '1:1' | '4:5'>('9:16');
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [previewQuality, setPreviewQuality] = useState<'source' | '1080p' | '720p' | '480p'>('1080p');
  const [pixelsPerSecond] = useState<number>(45);
  const [activeLineId, setActiveLineId] = useState<string | null>('line-1');
  const [isTrimStudioOpen, setIsTrimStudioOpen] = useState<boolean>(false);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>([]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const timelineScrollRef = useRef<HTMLDivElement>(null);
  const isScrubbingRef = useRef<boolean>(false);

  // ── THEME SWITCHER EFFECT ──
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('captik_theme', next);
  };

  useEffect(() => {
    const saved = (localStorage.getItem('captik_theme') as 'dark' | 'light') || 'dark';
    setTheme(saved);
    document.documentElement.setAttribute('data-theme', saved);
  }, []);

  // ── CAPTIK SHADOW PRESET CONFIG ──
  const [config, setConfig] = useState({
    fontFamily: 'Inter',
    fontWeight: '900',
    fontSize: 32,
    textCase: 'uppercase' as const,
    layout: 'splash' as const,
    primaryColor: '#FFFFFF',
    emphasisMode: 'spotlight' as const,
    emphasisColor: '#FACC15',
    emphasisScale: 1.4,
    effects: {
      dropShadow: { enabled: true, color: 'rgba(0,0,0,0.85)', x: 0, y: 4, blur: 12 },
      stroke: { enabled: false, color: '#000000', width: 0 },
      backgroundBox: { enabled: false, color: 'transparent', radius: 0, paddingX: 0, paddingY: 0 },
    },
  });

  // ── INITIAL CAPTIONS DATA ──
  const [lines, setLines] = useState<CaptionLine[]>([
    {
      id: 'line-1',
      start: 0.0,
      end: 1.4,
      words: [
        { id: 'w-1', word: 'Hi,', text: 'Hi,', start: 0.0, end: 0.4 },
        { id: 'w-2', word: "I'm", text: "I'm", start: 0.4, end: 0.9, isEmphasized: true },
        { id: 'w-3', word: 'Alan', text: 'Alan', start: 0.9, end: 1.4 },
      ],
    },
    {
      id: 'line-2',
      start: 1.4,
      end: 3.5,
      words: [
        { id: 'w-4', word: 'Cajicom', text: 'Cajicom', start: 1.4, end: 1.8 },
        { id: 'w-5', word: 'and', text: 'and', start: 1.8, end: 2.2 },
        { id: 'w-6', word: "I'll", text: "I'll", start: 2.2, end: 3.5, isEmphasized: true },
      ],
    },
    {
      id: 'line-3',
      start: 3.5,
      end: 5.2,
      words: [
        { id: 'w-7', word: 'authorize', text: 'authorize', start: 3.5, end: 4.0 },
        { id: 'w-8', word: 'this', text: 'this', start: 4.0, end: 4.5 },
        { id: 'w-9', word: 'Rebiter', text: 'Rebiter', start: 4.5, end: 5.2, isEmphasized: true },
      ],
    },
  ]);

  // Load Audio Waveform on startup
  useEffect(() => {
    if (videoUrl) {
      generateWaveformPeaks(videoUrl, 800)
        .then((p) => setWaveformPeaks(p))
        .catch(() => {
          // Synthetic audio peak fallback
          const dummy = Array.from({ length: 600 }, (_, index) => 0.1 + ((index * 37) % 80) / 100);
          setWaveformPeaks(dummy);
        });
    }
  }, [videoUrl]);

  // ── 2. VIDEO PLAYBACK ROOT FIX (Guaranteed .play() handling) ──
  const togglePlay = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      try {
        const AudioContextClass = window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioContextClass) {
          audioContextRef.current ||= new AudioContextClass();
          if (audioContextRef.current.state === 'suspended') await audioContextRef.current.resume();
        }
        video.muted = false;
        await video.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, []);

  useEffect(() => () => {
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => undefined);
    }
  }, []);

  const seekTo = useCallback((time: number) => {
    const clamped = Math.max(0, Math.min(duration, time));
    setCurrentTime(clamped);
    if (videoRef.current) {
      videoRef.current.currentTime = clamped;
    }
  }, [duration]);

  // Spacebar Hotkey
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement as HTMLElement)?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay]);

  // ── 3. TIMELINE SCRUBBING ──
  const handleTimelineScrub = useCallback((e: React.PointerEvent) => {
    if (e.button !== 0 || !timelineScrollRef.current) return;
    e.preventDefault();
    isScrubbingRef.current = true;

    const calcTime = (clientX: number) => {
      if (!timelineScrollRef.current) return 0;
      const rect = timelineScrollRef.current.getBoundingClientRect();
      const offsetX = clientX - rect.left + timelineScrollRef.current.scrollLeft;
      return Math.max(0, Math.min(duration, offsetX / pixelsPerSecond));
    };

    seekTo(calcTime(e.clientX));

    const handleMove = (moveEvt: PointerEvent) => {
      if (isScrubbingRef.current) seekTo(calcTime(moveEvt.clientX));
    };

    const handleUp = () => {
      isScrubbingRef.current = false;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  }, [duration, pixelsPerSecond, seekTo]);

  // Active line for current video playback
  const activeLine = useMemo(() => {
    return lines.find((l) => currentTime >= l.start && currentTime <= l.end) || null;
  }, [lines, currentTime]);

  const toggleWordEmphasis = (lineId: string, wordId: string) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.id !== lineId) return l;
        return {
          ...l,
          words: l.words.map((w) =>
            w.id === wordId ? { ...w, isEmphasized: !w.isEmphasized } : w
          ),
        };
      })
    );
  };

  return (
    <div className="flex flex-col w-screen h-screen overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)] select-none font-sans">
      
      {/* ── TOP NAVIGATION HEADER ── */}
      <header className="h-12 bg-[var(--bg-panel)] border-b border-[var(--border-subtle)] flex items-center justify-between px-4 z-30 shrink-0">
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-1.5 px-2.5 py-1 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <ArrowLeft size={13} /> Hub
          </button>
          <input
            type="text"
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            className="bg-transparent font-bold text-sm text-[var(--text-primary)] outline-none border-b border-transparent focus:border-amber-500 px-1"
          />
        </div>

        {/* Quality, Aspect Ratio, Theme & Grid Controls */}
        <div className="flex items-center gap-2">
          {/* Quality Selector */}
          <select
            value={previewQuality}
            onChange={(e) => setPreviewQuality(e.target.value as 'source' | '1080p' | '720p' | '480p')}
            className="bg-[var(--bg-surface)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] px-2 py-1 rounded font-mono outline-none cursor-pointer"
          >
            <option value="source">Source (Native)</option>
            <option value="1080p">1080p</option>
            <option value="720p">720p</option>
            <option value="480p">480p Potato</option>
          </select>

          {/* Aspect Ratio Switcher */}
          <div className="flex bg-[var(--bg-surface)] p-0.5 rounded border border-[var(--border-default)]">
            {(['9:16', '16:9', '1:1', '4:5'] as const).map((ratio) => (
              <button
                key={ratio}
                onClick={() => setAspectRatio(ratio)}
                className={`px-2.5 py-1 rounded text-[11px] font-mono font-medium ${
                  aspectRatio === ratio ? 'bg-amber-500 text-black font-bold' : 'text-[var(--text-muted)] hover:text-white'
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>

          {/* Dark / Light Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-white"
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          >
            {theme === 'dark' ? <Sun size={14} className="text-amber-400" /> : <Moon size={14} className="text-slate-800" />}
          </button>
        </div>

        <button className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs px-4 py-1.5 rounded shadow-md cursor-pointer">
          <Download size={13} /> Export Video
        </button>
      </header>

      {/* ── 3-COLUMN WORKSPACE ── */}
      <div className="flex flex-1 overflow-hidden relative">
        
        {/* LEFT PANEL: TRANSCRIPT */}
        <aside className="w-80 h-full bg-[var(--bg-panel)] border-r border-[var(--border-subtle)] flex flex-col shrink-0 overflow-hidden">
          <div className="p-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Settings2 size={13} /> Captions ({lines.length})
            </span>
            <button
              onClick={() => {
                const auto = autoEmphasizeAllLines(lines);
                setLines(auto);
              }}
              className="flex items-center gap-1 bg-amber-500/20 text-amber-400 border border-amber-500/40 text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer"
            >
              <Zap size={11} /> Auto-Emphasize
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar">
            {lines.map((line, idx) => (
              <div
                key={line.id}
                onClick={() => {
                  setActiveLineId(line.id);
                  seekTo(line.start);
                }}
                className={`p-2.5 rounded-lg border cursor-pointer ${
                  activeLineId === line.id
                    ? 'bg-[var(--bg-surface)] border-amber-500 shadow-md ring-1 ring-amber-500/40'
                    : 'bg-[var(--bg-surface)] border-[var(--border-default)]'
                }`}
              >
                <div className="text-[10px] text-[var(--text-muted)] font-mono mb-1.5">
                  Line {idx + 1} ({line.start.toFixed(1)}s → {line.end.toFixed(1)}s)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {line.words.map((word, wordIndex) => (
                    <button
                      key={word.id || `word-${wordIndex}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleWordEmphasis(line.id, word.id || `word-${wordIndex}`);
                      }}
                      className={`px-2 py-1 rounded text-xs font-medium border cursor-pointer ${
                        word.isEmphasized
                          ? 'bg-amber-500/25 border-amber-400 text-amber-300 font-bold'
                          : 'bg-[var(--bg-app)] border-[var(--border-default)] text-[var(--text-primary)] hover:border-amber-400'
                      }`}
                    >
                      {word.text}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* CENTER STAGE: VIDEO CANVAS & FLOATING HUD */}
        <main id="captik-video-stage" className="flex-1 h-full bg-[#08080A] flex flex-col items-center justify-center p-4 relative overflow-hidden">
          <div
            className={`relative rounded-lg overflow-hidden bg-black shadow-2xl border border-[var(--border-subtle)] ${
              aspectRatio === '9:16' ? 'aspect-[9/16] max-h-[78vh]' : 'aspect-video max-w-[75vw]'
            }`}
          >
            <video
              ref={videoRef}
              src={videoUrl}
              playsInline
              onClick={togglePlay}
              onTimeUpdate={() => videoRef.current && setCurrentTime(videoRef.current.currentTime)}
              onLoadedMetadata={() => videoRef.current && setDuration(videoRef.current.duration)}
              className={`w-full h-full object-cover cursor-pointer ${
                previewQuality === '480p' ? 'filter blur-[1px]' : ''
              }`}
            />

            {/* Subtitle Overlay */}
            {activeLine && (
              <div
                className="absolute pointer-events-none select-none flex flex-col items-center justify-center text-center w-full px-4"
                style={{ top: '75%', transform: 'translateY(-50%)', fontFamily: config.fontFamily }}
              >
                <div className="flex flex-col items-center">
                  {activeLine.words.some((w) => w.isEmphasized) && (
                    <span className="font-bold text-sm text-white drop-shadow-md leading-tight">
                      {activeLine.words.filter((w) => !w.isEmphasized).map((w) => w.text).join(' ')}
                    </span>
                  )}
                  {activeLine.words.filter((w) => w.isEmphasized).map((w) => (
                    <span
                      key={w.id}
                      className="font-black text-2xl text-amber-400 uppercase drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)] my-0.5"
                    >
                      {w.text}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── INTEGRATED ON-CANVAS VIDEO CONTROLS HUD ── */}
          <div className="mt-3">
            <CanvasVideoHUD
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              showGrid={showGrid}
              onTogglePlay={togglePlay}
              onSeek={seekTo}
              onToggleGrid={() => setShowGrid(!showGrid)}
              onOpenTrimStudio={() => setIsTrimStudioOpen(true)}
              videoElement={videoRef.current}
            />
          </div>
        </main>

        {/* RIGHT INSPECTOR: PRESETS */}
        <aside className="w-80 h-full bg-[var(--bg-panel)] border-l border-[var(--border-subtle)] flex flex-col shrink-0 p-3 space-y-3 overflow-y-auto custom-scrollbar">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-400">Captik Shadow Preset</span>
          
          <div className="rounded-lg border border-amber-500 bg-[var(--bg-surface)] p-3 space-y-3 shadow-md">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-[var(--text-primary)]">Captik Shadow</span>
              <div className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center text-black">
                <Check size={11} strokeWidth={3} />
              </div>
            </div>

            <div className="w-full h-16 bg-[var(--bg-app)] rounded border border-[var(--border-default)] flex flex-col items-center justify-center">
              <span className="text-[10px] text-[var(--text-muted)]">the quick</span>
              <span className="text-base font-extrabold text-amber-400 uppercase leading-none">BROWN</span>
              <span className="text-[10px] text-[var(--text-muted)]">fox jumps</span>
            </div>

            <div className="flex items-center justify-between bg-[var(--bg-panel)] p-2 rounded border border-[var(--border-default)]">
              <span className="text-xs text-[var(--text-secondary)]">Primary Color</span>
              <input
                type="color"
                value={config.primaryColor}
                onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })}
                className="w-6 h-6 rounded border border-[var(--border-default)] bg-transparent cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between bg-[var(--bg-panel)] p-2 rounded border border-[var(--border-default)]">
              <span className="text-xs text-[var(--text-secondary)]">Emphasis Color</span>
              <input
                type="color"
                value={config.emphasisColor}
                onChange={(e) => setConfig({ ...config, emphasisColor: e.target.value })}
                className="w-6 h-6 rounded border border-[var(--border-default)] bg-transparent cursor-pointer"
              />
            </div>
          </div>
        </aside>
      </div>

      {/* ── BOTTOM TIMELINE ── */}
      <footer className="h-44 bg-[var(--bg-panel)] border-t border-[var(--border-subtle)] flex flex-col shrink-0">
        <div
          ref={timelineScrollRef}
          className="relative flex-1 overflow-x-auto overflow-y-hidden custom-scrollbar bg-[var(--bg-app)]"
        >
          <div className="relative h-full" style={{ width: `${Math.max(800, duration * pixelsPerSecond)}px` }}>
            
            {/* Time Ruler */}
            <div className="absolute top-0 left-0 right-0 h-5 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] cursor-ew-resize z-20" onPointerDown={handleTimelineScrub}>
              {Array.from({ length: Math.ceil(duration) + 1 }).map((_, sec) => (
                <div key={sec} className="absolute top-0 bottom-0 pointer-events-none" style={{ left: `${sec * pixelsPerSecond}px` }}>
                  <span className="text-[9px] font-mono text-[var(--text-muted)] ml-1">{sec}s</span>
                </div>
              ))}
            </div>

            <div className="absolute top-5 bottom-0 left-0 right-0 cursor-pointer z-0" onPointerDown={handleTimelineScrub} />

            {/* Subtitle Track */}
            <div className="absolute top-6 left-0 right-0 h-14 pointer-events-none z-10">
              {lines.map((line) => (
                <div
                  key={line.id}
                  onClick={() => {
                    setActiveLineId(line.id);
                    seekTo(line.start);
                  }}
                  className={`absolute top-1 h-10 rounded border pointer-events-auto px-2 py-1 text-xs truncate cursor-pointer ${
                    activeLineId === line.id
                      ? 'bg-amber-500/25 border-amber-400 text-white font-bold'
                      : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]'
                  }`}
                  style={{
                    left: `${line.start * pixelsPerSecond}px`,
                    width: `${Math.max(20, (line.end - line.start) * pixelsPerSecond)}px`,
                  }}
                >
                  {line.words.map((w) => w.text).join(' ')}
                </div>
              ))}
            </div>

            {/* STRICTLY SYNCHRONIZED WAVEFORM TRACK */}
            <WaveformTrack
              waveformData={waveformPeaks.length > 0 ? { channelData: new Float32Array(waveformPeaks), sampleRate: 1, duration } : null}
              totalDuration={duration}
              pixelsPerSecond={pixelsPerSecond}
              isLightMode={theme === 'light'}
            />

            {/* Draggable Playhead Needle */}
            <div className="absolute top-0 bottom-0 z-40 pointer-events-none flex flex-col items-center" style={{ left: `${currentTime * pixelsPerSecond}px` }}>
              <div className="w-3.5 h-4 bg-amber-500 rounded-b cursor-ew-resize pointer-events-auto shadow-md" onPointerDown={handleTimelineScrub} />
              <div className="w-[1.5px] flex-1 bg-amber-500" />
            </div>

          </div>
        </div>
      </footer>

      {/* ── MODALS ── */}
      <VideoTrimStudioModal
        isOpen={isTrimStudioOpen}
        videoDuration={duration}
        thumbnails={[]}
        existingCaptions={lines}
        clips={[{ id: 'legacy-main-clip', name: projectTitle, start: 0, end: duration }]}
        onClose={() => setIsTrimStudioOpen(false)}
        onSaveTrimmedVideo={(_, updatedCaptions) => setLines(updatedCaptions)}
      />

      <TranscriptionProgressModal
        isOpen={isTranscribing}
        onComplete={() => setIsTranscribing(false)}
      />

    </div>
  );
};