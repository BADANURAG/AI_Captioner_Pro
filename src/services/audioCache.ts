const waveformCache = new Map<string, Float32Array>();

/**
 * Extracts and downsamples audio peaks to an ultra-lightweight Float32Array (800 points = 3.2KB RAM).
 * Closes AudioContext immediately to prevent browser memory leaks.
 */
export async function getCachedAudioPeaks(
  videoUrlOrBlob: string | Blob,
  targetBuckets = 800
): Promise<Float32Array> {
  const cacheKey =
    typeof videoUrlOrBlob === "string"
      ? videoUrlOrBlob
      : `blob_${videoUrlOrBlob.size}_${videoUrlOrBlob.type}`;

  if (waveformCache.has(cacheKey)) {
    return waveformCache.get(cacheKey)!;
  }

  let audioCtx: AudioContext | null = null;
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioContextClass();

    let arrayBuffer: ArrayBuffer;
    if (typeof videoUrlOrBlob === "string") {
      const cleanUrl = videoUrlOrBlob.startsWith("/public/")
        ? videoUrlOrBlob.replace("/public/", "/")
        : videoUrlOrBlob;
      const res = await fetch(cleanUrl);
      if (!res.ok) throw new Error("Audio resource unreachable");
      arrayBuffer = await res.arrayBuffer();
    } else {
      arrayBuffer = await videoUrlOrBlob.arrayBuffer();
    }

    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    const rawData = audioBuffer.getChannelData(0);
    const blockSize = Math.floor(rawData.length / targetBuckets);
    const peaks = new Float32Array(targetBuckets);

    for (let i = 0; i < targetBuckets; i++) {
      let sum = 0;
      const start = i * blockSize;
      for (let j = 0; j < blockSize; j += 8) {
        sum += Math.abs(rawData[start + j] || 0);
      }
      peaks[i] = Math.min(1, (sum / (blockSize / 8)) * 3.5);
    }

    waveformCache.set(cacheKey, peaks);
    return peaks;
  } catch (err) {
    console.warn("Audio peak extraction fallback", err);
    const fallback = new Float32Array(targetBuckets);
    for (let i = 0; i < targetBuckets; i++) {
      fallback[i] = Math.abs(Math.sin(i * 0.22) * 0.7 + Math.cos(i * 0.45) * 0.3);
    }
    return fallback;
  } finally {
    if (audioCtx && audioCtx.state !== "closed") {
      audioCtx.close().catch(() => {});
    }
  }
}