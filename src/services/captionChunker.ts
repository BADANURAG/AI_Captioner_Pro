import { WordItem, CaptionLine } from "../types";

export interface ChunkingOptions {
  maxWordsPerLine: number;
  minDurationSec: number;
  gapThresholdFrames: number;
  fps?: number;
}

export function rechunkWordsIntoLines(
  allWords: WordItem[],
  options: ChunkingOptions
): CaptionLine[] {
  const { maxWordsPerLine = 3, minDurationSec = 0.6, gapThresholdFrames = 15, fps = 30 } = options;
  const gapThresholdSec = gapThresholdFrames / fps;

  const lines: CaptionLine[] = [];
  let currentWords: WordItem[] = [];

  for (let i = 0; i < allWords.length; i++) {
    const currentWord = allWords[i];
    const prevWord = allWords[i - 1];

    const hasSignificantPause = prevWord && (currentWord.start - prevWord.end > gapThresholdSec);
    const reachedMaxWords = currentWords.length >= maxWordsPerLine;
    const currentDuration = currentWords.length > 0 ? currentWord.end - currentWords[0].start : 0;

    if (currentWords.length > 0 && (hasSignificantPause || (reachedMaxWords && currentDuration >= minDurationSec))) {
      lines.push({
        id: `line-${lines.length + 1}-${Date.now()}`,
        start: currentWords[0].start,
        end: currentWords[currentWords.length - 1].end,
        words: [...currentWords],
      });
      currentWords = [];
    }

    currentWords.push({
      ...currentWord,
      id: currentWord.id || `w-${i}-${Date.now()}`,
    });
  }

  if (currentWords.length > 0) {
    lines.push({
      id: `line-${lines.length + 1}-${Date.now()}`,
      start: currentWords[0].start,
      end: currentWords[currentWords.length - 1].end,
      words: [...currentWords],
    });
  }

  return lines;
}

/**
 * Shifts all caption lines and nested words globally by deltaMs
 */
export function shiftAllCaptionsByOffset(
  lines: CaptionLine[],
  deltaMs: number,
  maxDuration: number
): CaptionLine[] {
  const deltaSec = deltaMs / 1000;
  return lines.map((line) => {
    const newStart = Math.max(0, Math.min(maxDuration, Number((line.start + deltaSec).toFixed(3))));
    const newEnd = Math.max(newStart + 0.05, Math.min(maxDuration, Number((line.end + deltaSec).toFixed(3))));

    return {
      ...line,
      start: newStart,
      end: newEnd,
      words: line.words.map((w) => ({
        ...w,
        start: Math.max(0, Math.min(maxDuration, Number((w.start + deltaSec).toFixed(3)))),
        end: Math.max(w.start + 0.02, Math.min(maxDuration, Number((w.end + deltaSec).toFixed(3)))),
      })),
    };
  });
}