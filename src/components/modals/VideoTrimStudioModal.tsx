import React, { useEffect, useState } from "react";
import { CaptionLine, VideoClipSegment } from "../../types";
import { normalizeClipRange, remapCaptionsToClips, splitClip, trimClip } from "../../services/trimEngine";

interface VideoTrimStudioModalProps {
  isOpen: boolean;
  videoDuration: number;
  thumbnails: string[];
  existingCaptions: CaptionLine[];
  clips: VideoClipSegment[];
  onClose: () => void;
  onSaveTrimmedVideo: (clips: VideoClipSegment[], captions: CaptionLine[]) => void;
}

export const VideoTrimStudioModal: React.FC<VideoTrimStudioModalProps> = ({
  isOpen,
  videoDuration,
  thumbnails,
  existingCaptions,
  clips,
  onClose,
  onSaveTrimmedVideo,
}) => {
  const [draftClips, setDraftClips] = useState<VideoClipSegment[]>(clips);
  const [selectedClipId, setSelectedClipId] = useState(clips[0]?.id || "");
  const selectedClip = draftClips.find((clip) => clip.id === selectedClipId) || draftClips[0];

  useEffect(() => {
    if (isOpen) {
      setDraftClips(clips);
      setSelectedClipId(clips[0]?.id || "");
    }
  }, [clips, isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSaveTrimmedVideo(draftClips, remapCaptionsToClips(existingCaptions, draftClips));
    onClose();
  };

  const updateSelectedClip = (start: number, end: number) => {
    if (!selectedClip) return;
    const range = normalizeClipRange(start, end, videoDuration);
    setDraftClips((current) => current.map((clip) => clip.id === selectedClip.id ? { ...clip, ...range } : clip));
  };

  const handleSplit = () => {
    if (!selectedClip) return;
    const replacement = splitClip(selectedClip, (selectedClip.start + selectedClip.end) / 2);
    if (replacement.length === 1) return;
    setDraftClips((current) => current.flatMap((clip) => clip.id === selectedClip.id ? replacement : [clip]));
    setSelectedClipId(replacement[0].id);
  };

  const handleTrim = () => {
    if (!selectedClip) return;
    const trimmed = trimClip(selectedClip, selectedClip.start, selectedClip.end);
    if (!trimmed) return;
    setDraftClips((current) => current.map((clip) => clip.id === selectedClip.id ? trimmed : clip));
  };

  const moveSelectedClip = (direction: -1 | 1) => {
    if (!selectedClip) return;
    setDraftClips((current) => {
      const index = current.findIndex((clip) => clip.id === selectedClip.id);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return current;
      const reordered = [...current];
      [reordered[index], reordered[nextIndex]] = [reordered[nextIndex], reordered[index]];
      return reordered;
    });
  };

  const removeSelectedClip = () => {
    if (!selectedClip || draftClips.length <= 1) return;
    const remaining = draftClips.filter((clip) => clip.id !== selectedClip.id);
    setDraftClips(remaining);
    setSelectedClipId(remaining[0]?.id || "");
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-app)] text-[var(--text-primary)]">
      <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] px-5">
        <div><div className="text-[10px] font-bold uppercase tracking-widest text-amber-400">Captik Studio</div><h2 className="text-sm font-bold">Trim Studio</h2></div>
        <div className="flex items-center gap-2"><span className="rounded bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-amber-400">Trim Studio</span><button type="button" onClick={onClose} className="rounded border border-[var(--border-default)] px-3 py-1.5 text-xs">Back to Editor</button></div>
      </div>
      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-[minmax(0,1fr)_320px] gap-5 overflow-hidden p-5">
      <div className="flex min-h-0 flex-col rounded-lg border border-[var(--border-default)] bg-[var(--bg-panel)] p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between"><span className="text-xs text-[var(--text-secondary)]">Source preview</span><span className="font-mono text-xs text-amber-400">{draftClips.length} clips</span></div>
        <div className="mb-4 h-24 overflow-hidden rounded border border-[var(--border-default)] bg-black">
          {thumbnails[0] && <img src={thumbnails[0]} alt="Video preview" className="h-full w-full object-cover" />}
        </div>
        <p className="mb-3 text-xs text-[var(--text-secondary)]">Cut the source into independent clips, then trim each clip before saving.</p>
        <div className="mb-4 flex-1 space-y-1 overflow-y-auto">
          {draftClips.map((clip, index) => (
            <button
              key={clip.id}
              type="button"
              onClick={() => setSelectedClipId(clip.id)}
              className={`flex w-full items-center justify-between rounded border px-3 py-2 text-left text-xs ${clip.id === selectedClip?.id ? "border-amber-500 bg-amber-500/10" : "border-[var(--border-default)]"}`}
            >
              <span>{index + 1}. {clip.name}</span>
              <span>{clip.start.toFixed(2)}s - {clip.end.toFixed(2)}s</span>
            </button>
          ))}
        </div>
        {selectedClip && (
          <div className="mb-5 grid grid-cols-2 gap-2 text-xs">
            <label>Start<input type="number" min={0} max={videoDuration} step={0.01} value={selectedClip.start} onChange={(e) => updateSelectedClip(Number(e.target.value), selectedClip.end)} className="mt-1 w-full rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-1" /></label>
            <label>End<input type="number" min={0} max={videoDuration} step={0.01} value={selectedClip.end} onChange={(e) => updateSelectedClip(selectedClip.start, Number(e.target.value))} className="mt-1 w-full rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-1" /></label>
            <button type="button" onClick={handleTrim} className="rounded border border-[var(--border-default)] px-3 py-1.5">Apply Trim</button>
            <button type="button" onClick={handleSplit} className="rounded border border-amber-500 px-3 py-1.5 text-amber-400">Split at midpoint</button>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded border border-[var(--border-default)] px-3 py-1.5 text-xs">Cancel</button>
          <button type="button" onClick={handleSave} className="rounded bg-amber-500 px-3 py-1.5 text-xs font-bold text-black">Save Clips</button>
        </div>
      </div>
      <aside className="min-h-0 overflow-y-auto rounded-lg border border-[var(--border-default)] bg-[var(--bg-panel)] p-4">
        <div className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">Clip controls</div>
        {selectedClip && <div className="mb-4 grid grid-cols-2 gap-2"><button type="button" onClick={() => moveSelectedClip(-1)} className="rounded border border-[var(--border-default)] px-2 py-1.5 text-xs">Move earlier</button><button type="button" onClick={() => moveSelectedClip(1)} className="rounded border border-[var(--border-default)] px-2 py-1.5 text-xs">Move later</button><button type="button" onClick={removeSelectedClip} disabled={draftClips.length <= 1} className="col-span-2 rounded border border-red-500/50 px-2 py-1.5 text-xs text-red-400 disabled:opacity-40">Remove clip</button></div>}
        <div className="text-[11px] leading-5 text-[var(--text-secondary)]">Select a clip to adjust its source range. Saving rebuilds caption timing in the new clip order.</div>
      </aside>
      </div>
    </div>
  );
};
