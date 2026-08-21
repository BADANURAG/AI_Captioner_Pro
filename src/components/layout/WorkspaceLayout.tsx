import React, { useState, useCallback, useRef } from "react";

const STORAGE_KEY = "captik_workspace_panel_sizes";

interface PanelSizes {
  leftWidth: number;
  rightWidth: number;
  timelineHeight: number;
}

const DEFAULT_SIZES: PanelSizes = {
  leftWidth: 320,
  rightWidth: 340,
  timelineHeight: 200,
};

const CONSTRAINTS = {
  leftMin: 240,
  leftMax: 480,
  rightMin: 280,
  rightMax: 500,
  timelineMin: 140,
  timelineMax: 380,
};

interface WorkspaceLayoutProps {
  header: React.ReactNode;
  leftPanel: React.ReactNode;
  centerStage: React.ReactNode;
  rightPanel: React.ReactNode;
  timeline: React.ReactNode;
}

export const WorkspaceLayout: React.FC<WorkspaceLayoutProps> = ({
  header,
  leftPanel,
  centerStage,
  rightPanel,
  timeline,
}) => {
  const [sizes, setSizes] = useState<PanelSizes>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_SIZES;
    } catch {
      return DEFAULT_SIZES;
    }
  });

  const activeResizerRef = useRef<"left" | "right" | "bottom" | null>(null);

  const saveSizes = (updated: PanelSizes) => {
    setSizes(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  };

  const handlePointerDown = (type: "left" | "right" | "bottom", e: React.PointerEvent) => {
    e.preventDefault();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
    activeResizerRef.current = type;
  };

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!activeResizerRef.current) return;

    if (activeResizerRef.current === "left") {
      const newWidth = Math.max(CONSTRAINTS.leftMin, Math.min(CONSTRAINTS.leftMax, e.clientX));
      setSizes((prev) => ({ ...prev, leftWidth: newWidth }));
    } else if (activeResizerRef.current === "right") {
      const newWidth = Math.max(
        CONSTRAINTS.rightMin,
        Math.min(CONSTRAINTS.rightMax, window.innerWidth - e.clientX)
      );
      setSizes((prev) => ({ ...prev, rightWidth: newWidth }));
    } else if (activeResizerRef.current === "bottom") {
      const newHeight = Math.max(
        CONSTRAINTS.timelineMin,
        Math.min(CONSTRAINTS.timelineMax, window.innerHeight - e.clientY)
      );
      setSizes((prev) => ({ ...prev, timelineHeight: newHeight }));
    }
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (!activeResizerRef.current) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
    activeResizerRef.current = null;
    saveSizes(sizes);
  }, [sizes]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
        backgroundColor: "#0A0B0D",
        userSelect: "none",
        color: "#F4F4F5",
        fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      {/* ── Top Header Bar ── */}
      <header style={{ height: "48px", width: "100%", borderBottom: "1px solid rgba(255, 255, 255, 0.08)", backgroundColor: "#141517", flexShrink: 0, zIndex: 30 }}>
        {header}
      </header>

      {/* ── Middle Split Columns ── */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden", position: "relative" }}>
        
        {/* Left Panel */}
        <aside style={{ width: `${sizes.leftWidth}px`, height: "100%", backgroundColor: "#141517", borderRight: "1px solid rgba(255, 255, 255, 0.08)", flexShrink: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          {leftPanel}
        </aside>

        {/* Resizer Handle: Left */}
        <div
          style={{ width: "6px", height: "100%", cursor: "col-resize", zIndex: 20, flexShrink: 0, marginRight: "-6px" }}
          onPointerDown={(e) => handlePointerDown("left", e)}
        />

        {/* Center Canvas Stage */}
        <main style={{ flex: 1, height: "100%", backgroundColor: "#08080A", position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {centerStage}
        </main>

        {/* Resizer Handle: Right */}
        <div
          style={{ width: "6px", height: "100%", cursor: "col-resize", zIndex: 20, flexShrink: 0, marginLeft: "-6px" }}
          onPointerDown={(e) => handlePointerDown("right", e)}
        />

        {/* Right Inspector Panel */}
        <aside style={{ width: `${sizes.rightWidth}px`, height: "100%", backgroundColor: "#141517", borderLeft: "1px solid rgba(255, 255, 255, 0.08)", flexShrink: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          {rightPanel}
        </aside>

      </div>

      {/* Resizer Handle: Bottom */}
      <div
        style={{ height: "6px", width: "100%", cursor: "row-resize", zIndex: 30, flexShrink: 0 }}
        onPointerDown={(e) => handlePointerDown("bottom", e)}
      />

      {/* ── Bottom Timeline ── */}
      <footer style={{ height: `${sizes.timelineHeight}px`, width: "100%", backgroundColor: "#0E0F12", flexShrink: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
        {timeline}
      </footer>
    </div>
  );
};