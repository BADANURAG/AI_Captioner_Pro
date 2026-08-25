import { useState, useRef, useCallback } from "react";
import { calculateSnap, SnapTarget } from "../services/snapEngine";

export type DragMode = "move" | "trim-start" | "trim-end";

export interface DragState {
  activeId: string;
  mode: DragMode;
  initialStart: number;
  initialEnd: number;
  currentStart: number;
  currentEnd: number;
  snapLineTime: number | null;
}

interface UseTimelineDragOptions {
  pixelsPerSecond: number;
  minDuration?: number;
  maxDuration: number;
  snappingEnabled: boolean;
  onCommit: (id: string, newStart: number, newEnd: number) => void;
}

export function useTimelineDrag({
  pixelsPerSecond,
  minDuration = 0.2,
  maxDuration,
  snappingEnabled,
  onCommit,
}: UseTimelineDragOptions) {
  const [dragState, setDragState] = useState<DragState | null>(null);
  const dragRef = useRef<{
    startX: number;
    initialStart: number;
    initialEnd: number;
    id: string;
    mode: DragMode;
    targets: SnapTarget[];
  } | null>(null);

  const startDrag = useCallback(
    (
      e: React.PointerEvent,
      id: string,
      mode: DragMode,
      start: number,
      end: number,
      snapTargets: SnapTarget[]
    ) => {
      // Left click strictly for timeline manipulation
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();

      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch (error) {
        console.error("Unable to capture timeline pointer", error);
      }

      dragRef.current = {
        startX: e.clientX,
        initialStart: start,
        initialEnd: end,
        id,
        mode,
        targets: snapTargets,
      };

      setDragState({
        activeId: id,
        mode,
        initialStart: start,
        initialEnd: end,
        currentStart: start,
        currentEnd: end,
        snapLineTime: null,
      });
    },
    []
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragRef.current) return;

      const { startX, initialStart, initialEnd, id, mode, targets } = dragRef.current;
      const deltaPx = e.clientX - startX;
      const deltaSec = deltaPx / pixelsPerSecond;

      let newStart = initialStart;
      let newEnd = initialEnd;
      let snapLine: number | null = null;

      // Invert snapping when Shift is held
      const isSnapActive = e.shiftKey ? !snappingEnabled : snappingEnabled;

      if (mode === "move") {
        const duration = initialEnd - initialStart;
        const candidateStart = initialStart + deltaSec;

        const snapStart = calculateSnap(candidateStart, targets, pixelsPerSecond, 8, isSnapActive);
        newStart = snapStart.snappedTime;
        newEnd = newStart + duration;

        if (!snapStart.isSnapped) {
          const candidateEnd = initialEnd + deltaSec;
          const snapEnd = calculateSnap(candidateEnd, targets, pixelsPerSecond, 8, isSnapActive);
          if (snapEnd.isSnapped) {
            newEnd = snapEnd.snappedTime;
            newStart = newEnd - duration;
            snapLine = snapEnd.snapLineTime;
          }
        } else {
          snapLine = snapStart.snapLineTime;
        }

        // Boundary Clamp
        if (newStart < 0) {
          newStart = 0;
          newEnd = duration;
        }
        if (newEnd > maxDuration) {
          newEnd = maxDuration;
          newStart = Math.max(0, maxDuration - duration);
        }
      } else if (mode === "trim-start") {
        const candidateStart = initialStart + deltaSec;
        const snap = calculateSnap(candidateStart, targets, pixelsPerSecond, 8, isSnapActive);

        newStart = Math.max(0, Math.min(initialEnd - minDuration, snap.snappedTime));
        snapLine = snap.snapLineTime;
      } else if (mode === "trim-end") {
        const candidateEnd = initialEnd + deltaSec;
        const snap = calculateSnap(candidateEnd, targets, pixelsPerSecond, 8, isSnapActive);

        newEnd = Math.min(maxDuration, Math.max(initialStart + minDuration, snap.snappedTime));
        snapLine = snap.snapLineTime;
      }

      setDragState({
        activeId: id,
        mode,
        initialStart,
        initialEnd,
        currentStart: Number(newStart.toFixed(3)),
        currentEnd: Number(newEnd.toFixed(3)),
        snapLineTime: snapLine,
      });
    },
    [pixelsPerSecond, minDuration, maxDuration, snappingEnabled]
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (!dragRef.current || !dragState) return;

      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch (error) {
        console.error("Unable to release timeline pointer", error);
      }

      // Commit changes to persistent project state on drop
      if (
        dragState.currentStart !== dragRef.current.initialStart ||
        dragState.currentEnd !== dragRef.current.initialEnd
      ) {
        onCommit(dragState.activeId, dragState.currentStart, dragState.currentEnd);
      }

      dragRef.current = null;
      setDragState(null);
    },
    [dragState, onCommit]
  );

  return {
    dragState,
    startDrag,
    onPointerMove,
    onPointerUp,
  };
}