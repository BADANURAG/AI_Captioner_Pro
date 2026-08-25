import React, { useRef, useEffect } from "react";
import { WaveformData, drawTimeSyncedWaveform } from "../../services/audioWaveformEngine";

interface WaveformTrackProps {
  waveformData: WaveformData | null;
  totalDuration: number;
  pixelsPerSecond: number;
  isLightMode: boolean;
}

export const WaveformTrack: React.FC<WaveformTrackProps> = ({
  waveformData,
  totalDuration,
  pixelsPerSecond,
  isLightMode,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const totalWidthPx = Math.max(1000, totalDuration * pixelsPerSecond);

  useEffect(() => {
    if (canvasRef.current) {
      drawTimeSyncedWaveform(
        canvasRef.current,
        waveformData,
        pixelsPerSecond,
        totalDuration,
        isLightMode
      );
    }
  }, [waveformData, totalDuration, pixelsPerSecond, isLightMode, totalWidthPx]);

  return (
    <div style={{ position: "absolute", top: "86px", left: 0, right: 0, height: "36px", pointerEvents: "none", zIndex: 10, opacity: 0.85 }}>
      <canvas ref={canvasRef} style={{ height: "100%", width: `${totalWidthPx}px`, display: "block" }} />
    </div>
  );
};