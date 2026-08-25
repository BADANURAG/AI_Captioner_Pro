import * as Comlink from "comlink";
import type { mediaWorker } from "../workers/mediaWorker";

let workerRemote: Comlink.Remote<typeof mediaWorker> | null = null;
let workerInstance: Worker | null = null;
const peakMemoryCache = new Map<string, Float32Array>();

function getMediaWorker(): Comlink.Remote<typeof mediaWorker> {
  if (!workerRemote) {
    workerInstance = new Worker(new URL("../workers/mediaWorker.ts", import.meta.url), { type: "module" });
    workerRemote = Comlink.wrap<typeof mediaWorker>(workerInstance);
  }
  return workerRemote;
}

export async function fetchOptimizedPeaks(videoSource: string | Blob, targetBuckets = 800): Promise<Float32Array> {
  const cacheKey = typeof videoSource === "string" ? videoSource : `blob_${videoSource.size}_${videoSource.type}`;
  const cached = peakMemoryCache.get(cacheKey);
  if (cached) return cached;

  const response = typeof videoSource === "string" ? await fetch(videoSource) : null;
  const arrayBuffer = response ? await response.arrayBuffer() : await (videoSource as Blob).arrayBuffer();
  const audioContext = new AudioContext();
  try {
    const decoded = await audioContext.decodeAudioData(arrayBuffer);
    const channelData = decoded.getChannelData(0).slice();
    const result = await getMediaWorker().extractPeaks(Comlink.transfer(channelData, [channelData.buffer]), decoded.duration, targetBuckets);
    peakMemoryCache.set(cacheKey, result.peaks);
    return result.peaks;
  } finally {
    await audioContext.close().catch(() => undefined);
  }
}

export function disposeMediaWorker(): void {
  workerInstance?.terminate();
  workerInstance = null;
  workerRemote = null;
  peakMemoryCache.clear();
}
