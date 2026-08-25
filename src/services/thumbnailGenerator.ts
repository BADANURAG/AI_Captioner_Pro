/**
 * Extracts a lightweight JPEG thumbnail of the video at targetTime for NLE tracks.
 */
export async function extractVideoFrameThumbnail(
  videoSource: string | File,
  targetTime = 0.0,
  thumbWidth = 96,
  thumbHeight = 54
): Promise<string> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.playsInline = true;

    const url = typeof videoSource === "string" ? videoSource : URL.createObjectURL(videoSource);
    video.src = url;

    video.onloadedmetadata = () => {
      video.currentTime = Math.min(targetTime, video.duration || 1);
    };

    video.onseeked = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = thumbWidth;
        canvas.height = thumbHeight;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, thumbWidth, thumbHeight);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
          if (typeof videoSource !== "string") URL.revokeObjectURL(url);
          resolve(dataUrl);
        } else {
          resolve("");
        }
      } catch {
        resolve("");
      }
    };

    video.onerror = () => resolve("");
  });
}