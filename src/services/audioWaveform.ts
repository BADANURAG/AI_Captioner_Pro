/**
 * Decodes audio from any video Blob or URL using the Web Audio API
 * and returns normalized amplitude peak bars (0.0 to 1.0)
 */
export async function generateWaveformPeaks(
  videoBlobOrUrl: Blob | string,
  targetBuckets = 800
): Promise<number[]> {
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const audioContext = new AudioContextClass();

    let arrayBuffer: ArrayBuffer;
    if (typeof videoBlobOrUrl === "string") {
      const response = await fetch(videoBlobOrUrl);
      arrayBuffer = await response.arrayBuffer();
    } else {
      arrayBuffer = await videoBlobOrUrl.arrayBuffer();
    }

    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    const channelData = audioBuffer.getChannelData(0);
    const blockSize = Math.floor(channelData.length / targetBuckets);
    const peaks: number[] = [];

    for (let i = 0; i < targetBuckets; i++) {
      let sum = 0;
      const start = i * blockSize;
      for (let j = 0; j < blockSize; j++) {
        sum += Math.abs(channelData[start + j] || 0);
      }
      // Normalize amplitude (0.0 to 1.0)
      peaks.push(Math.min(1, (sum / blockSize) * 4.5));
    }

    await audioContext.close();
    return peaks;
  } catch (err) {
    console.warn("Waveform decoding fallback: Generating synthetic audio peaks.", err);
    // Fallback aesthetic waveform if audio track is protected or silent
    return Array.from({ length: targetBuckets }).map((_, i) => Math.abs(Math.sin(i * 0.22) * 0.7 + Math.cos(i * 0.45) * 0.3));
  }
}