import { CaptionLine, VideoClipSegment } from "../types";

export function normalizeClipRange(start: number, end: number, duration: number) {
  const boundedStart = Math.max(0, Math.min(start, duration));
  const boundedEnd = Math.max(boundedStart, Math.min(end, duration));
  return { start: boundedStart, end: boundedEnd };
}

export function splitClip(clip: VideoClipSegment, splitAt: number): VideoClipSegment[] {
  const point = Math.max(clip.start, Math.min(splitAt, clip.end));
  if (point <= clip.start || point >= clip.end) return [clip];
  return [
    { ...clip, id: `${clip.id}-a`, name: `${clip.name} 1`, end: point },
    { ...clip, id: `${clip.id}-b`, name: `${clip.name} 2`, start: point },
  ];
}

export function trimClip(clip: VideoClipSegment, start: number, end: number): VideoClipSegment | null {
  const range = normalizeClipRange(start, end, clip.end);
  if (range.end - range.start < 0.05) return null;
  return { ...clip, start: range.start, end: range.end };
}

export function remapCaptionsToClips(captions: CaptionLine[], clips: VideoClipSegment[]): CaptionLine[] {
  let outputOffset = 0;
  const remapped: CaptionLine[] = [];

  for (const clip of clips) {
    const clipDuration = clip.end - clip.start;
    for (const caption of captions) {
      const start = Math.max(caption.start, clip.start);
      const end = Math.min(caption.end, clip.end);
      if (end <= start) continue;

      const words = caption.words
        .filter((word) => word.end > start && word.start < end)
        .map((word) => ({
          ...word,
          start: Math.max(word.start, start) - clip.start + outputOffset,
          end: Math.min(word.end, end) - clip.start + outputOffset,
        }));
      if (words.length === 0) continue;

      remapped.push({
        ...caption,
        id: `${caption.id}-${clip.id}`,
        start: start - clip.start + outputOffset,
        end: end - clip.start + outputOffset,
        words,
      });
    }
    outputOffset += clipDuration;
  }

  return remapped.sort((a, b) => a.start - b.start);
}
