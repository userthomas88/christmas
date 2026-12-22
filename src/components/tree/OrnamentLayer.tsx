import { useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { ORNAMENTS, OrnamentIcon } from '@/features/ornaments/catalog';
import { clampToCrown } from '@/features/tree/crown';
import { useTreeStore } from '@/store/useTreeStore';
import type { OrnamentPlacement } from '@/types';
import styles from './OrnamentLayer.module.css';

interface OrnamentLayerProps {
  frameRef: RefObject<HTMLDivElement | null>;
}

/** 装饰挂件层：点选、拖动微调、Delete 移除 */
export function OrnamentLayer({ frameRef }: OrnamentLayerProps) {
  const ornaments = useTreeStore((state) => state.ornaments);
  const selectedId = useTreeStore((state) => state.selectedOrnamentId);
  const selectOrnament = useTreeStore((state) => state.selectOrnament);
  const moveOrnament = useTreeStore((state) => state.moveOrnament);
  const removeOrnament = useTreeStore((state) => state.removeOrnament);

  const dragRef = useRef<{ id: string; moved: boolean; startX: number; startY: number } | null>(null);
  const [dragPoint, setDragPoint] = useState<{ id: string; x: number; y: number } | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const positionOf = (item: OrnamentPlacement) =>
    dragPoint && dragPoint.id === item.id ? dragPoint : { x: item.x, y: item.y };

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>, item: OrnamentPlacement) => {
    event.stopPropagation();
    selectOrnament(item.id);
    dragRef.current = {
      id: item.id,
      moved: false,
      startX: event.clientX,
      startY: event.clientY,
    };
    setDragPoint({ id: item.id, x: item.x, y: item.y });
    setDraggingId(item.id);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* 某些环境不支持指针捕获，忽略 */
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    const frame = frameRef.current;
    if (!drag || !frame) return;
    if (!drag.moved) {
      const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
      if (distance < 4) return;
      drag.moved = true;
    }
    const rect = frame.getBoundingClientRect();
    const point = clampToCrown({
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    });
    setDragPoint({ id: drag.id, x: point.x, y: point.y });
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    const frame = frameRef.current;
    dragRef.current = null;
    setDraggingId(null);
    setDragPoint(null);
    if (!drag || !frame || !drag.moved) return;
    const rect = frame.getBoundingClientRect();
    const point = clampToCrown({
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    });
    moveOrnament(drag.id, point.x, point.y);
  };

  return (
    <div className={styles.layer}>
      {ornaments.map((item) => {
        const point = positionOf(item);
        const style = {
          left: `${point.x * 100}%`,
          top: `${point.y * 100}%`,
          '--rot': `${item.rotation}deg`,
        } as CSSProperties;
        const label = ORNAMENTS.find((entry) => entry.kind === item.kind)?.label ?? '装饰';
        return (
          <button
            key={item.id}
            type="button"
            className={styles.ornament}
            style={style}
            data-selected={selectedId === item.id}
            data-dragging={draggingId === item.id}
            aria-label={`${label}挂件，可拖动调整位置，按 Delete 移除`}
            aria-pressed={selectedId === item.id}
            onPointerDown={(event) => handlePointerDown(event, item)}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onClick={(event) => {
              event.stopPropagation();
              selectOrnament(item.id);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Delete' || event.key === 'Backspace') {
                event.preventDefault();
                removeOrnament(item.id);
              }
            }}
          >
            <OrnamentIcon kind={item.kind} />
          </button>
        );
      })}
    </div>
  );
}
