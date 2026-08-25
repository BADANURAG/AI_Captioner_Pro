import * as Comlink from "comlink";

export interface WaveformOutput {
  peaks: Float32Array;
  duration: number;
}

export const mediaWorker = {
  extractPeaks(channelData: Float32Array, duration: number, targetBuckets = 800): WaveformOutput {
    const peaks = new Float32Array(targetBuckets);
    const blockSize = Math.max(1, Math.floor(channelData.length / targetBuckets));
    for (let bucket = 0; bucket < targetBuckets; bucket += 1) {
      let sum = 0;
      let samples = 0;
      const start = bucket * blockSize;
      const end = Math.min(channelData.length, start + blockSize);
      for (let index = start; index < end; index += 8) {
        sum += Math.abs(channelData[index] || 0);
        samples += 1;
      }
      peaks[bucket] = samples ? Math.min(1, (sum / samples) * 3.5) : 0;
    }
    return { peaks, duration };
  },
};

Comlink.expose(mediaWorker);
