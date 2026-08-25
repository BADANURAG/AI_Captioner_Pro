export async function generateWaveformPeaks(
  videoBlobOrUrl: Blob | string,
  targetBuckets = 800
): Promise<number[]> {
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const audioContext = new AudioContextClass();

    let arrayBuffer: ArrayBuffer;
    if (typeof videoBlobOrUrl === "string") {
      // Fix: Normalize path to prevent /public/ 404s in Vite
      const cleanUrl = videoBlobOrUrl.startsWith("/public/") ? videoBlobOrUrl.replace("/public/", "/") : videoBlobOrUrl;
      const response = await fetch(cleanUrl);
      if (!response.ok) throw new Error("Audio file not reachable");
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
      peaks.push(Math.min(1, (sum / blockSize) * 4.5));
    }

    await audioContext.close();
    return peaks;
  } catch {
    // Return smooth fallback peak values if audio fails to decode
    return Array.from({ length: targetBuckets }).map((_, i) => Math.abs(Math.sin(i * 0.22) * 0.7 + Math.cos(i * 0.45) * 0.3));
  }
}