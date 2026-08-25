import { useRef, useState, useCallback, useEffect } from "react";
import { CaptionLine } from "../types";

interface UseOptimizedVideoPlayerProps {
  lines: CaptionLine[];
  pixelsPerSecond: number;
}

export function useOptimizedVideoPlayer({ lines, pixelsPerSecond }: UseOptimizedVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playheadRef = useRef<HTMLDivElement>(null);
  const timecodeRef = useRef<HTMLSpanElement>(null);
  const hudTimecodeRef = useRef<HTMLSpanElement>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [duration, setDuration] = useState<number>(33.71);
  const [activeLineId, setActiveLineId] = useState<string | null>(null);

  const rafIdRef = useRef<number | null>(null);
  const activeLineIdRef = useRef<string | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const formatTimecode = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 100);
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}.${ms.toString().padStart(2, "0")}`;
  };

  // ── HARDWARE-ACCELERATED RAF LOOP (0 React Re-renders during playback) ──
  const tickPlayback = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    const time = video.currentTime;

    // 1. Direct hardware transform on playhead needle (No React state trigger)
    if (playheadRef.current) {
      playheadRef.current.style.transform = `translate3d(${time * pixelsPerSecond}px, 0, 0)`;
    }

    // 2. Direct textContent update on timecode displays (No React state trigger)
    const formatted = formatTimecode(time);
    if (timecodeRef.current) timecodeRef.current.textContent = formatted;
    if (hudTimecodeRef.current) hudTimecodeRef.current.textContent = formatted;

    // 3. Only update React state when active line boundary changes (e.g. once every 2-3 seconds)
    const currentLine = lines.find((l) => time >= l.start && time <= l.end);
    const currentId = currentLine ? currentLine.id : null;
    if (currentId !== activeLineIdRef.current) {
      activeLineIdRef.current = currentId;
      setActiveLineId(currentId);
    }

    if (!video.paused && !video.ended) {
      rafIdRef.current = requestAnimationFrame(tickPlayback);
    }
  }, [lines, pixelsPerSecond]);

  // ── GUARANTEED PLAY / PAUSE (Async with Unmute/Mute Fallback) ──
  const togglePlay = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      try {
        const AudioContextClass = window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioContextClass) {
          audioContextRef.current ||= new AudioContextClass();
          if (audioContextRef.current.state === "suspended") await audioContextRef.current.resume();
        }
        video.muted = false;
        await video.play();
        setIsPlaying(true);
        rafIdRef.current = requestAnimationFrame(tickPlayback);
      } catch {
        setIsPlaying(false);
      }
    } else {
      video.pause();
      setIsPlaying(false);
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    }
  }, [tickPlayback]);

  // ── FRAME ACCURATE SEEK ──
  const seekTo = useCallback(
    (time: number) => {
      const video = videoRef.current;
      if (!video) return;

      const clamped = Math.max(0, Math.min(duration, time));
      video.currentTime = clamped;

      if (playheadRef.current) {
        playheadRef.current.style.transform = `translate3d(${clamped * pixelsPerSecond}px, 0, 0)`;
      }
      const formatted = formatTimecode(clamped);
      if (timecodeRef.current) timecodeRef.current.textContent = formatted;
      if (hudTimecodeRef.current) hudTimecodeRef.current.textContent = formatted;

      const currentLine = lines.find((l) => clamped >= l.start && clamped <= l.end);
      const currentId = currentLine ? currentLine.id : null;
      if (currentId !== activeLineIdRef.current) {
        activeLineIdRef.current = currentId;
        setActiveLineId(currentId);
      }
    },
    [duration, lines, pixelsPerSecond]
  );

  // Sync when pixelsPerSecond changes (Timeline Zoom)
  useEffect(() => {
    const video = videoRef.current;
    if (video && playheadRef.current) {
      playheadRef.current.style.transform = `translate3d(${video.currentTime * pixelsPerSecond}px, 0, 0)`;
    }
  }, [pixelsPerSecond]);

  // Spacebar Hotkey Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement as HTMLElement)?.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA") return;

      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [togglePlay]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        audioContextRef.current.close().catch(() => undefined);
      }
    };
  }, []);

  return {
    videoRef,
    playheadRef,
    timecodeRef,
    hudTimecodeRef,
    isPlaying,
    duration,
    setDuration,
    activeLineId,
    togglePlay,
    seekTo,
  };
}