import { useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

const MIN_DISTANCE = 48;

/** Pointer Events 实现的横向滑动，避免引入手势库 */
export function useSwipe(onSwipe: (direction: 'left' | 'right') => void, enabled = true) {
  const start = useRef<{ x: number; y: number } | null>(null);

  return {
    onPointerDown(event: ReactPointerEvent) {
      if (!enabled) return;
      start.current = { x: event.clientX, y: event.clientY };
    },
    onPointerUp(event: ReactPointerEvent) {
      if (!enabled || !start.current) return;
      const dx = event.clientX - start.current.x;
      const dy = event.clientY - start.current.y;
      start.current = null;
      if (Math.abs(dx) > MIN_DISTANCE && Math.abs(dx) > Math.abs(dy) * 1.3) {
        onSwipe(dx > 0 ? 'right' : 'left');
      }
    },
    onPointerCancel() {
      start.current = null;
    },
  };
}
