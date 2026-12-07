import React, { useCallback, useRef } from 'react';

export interface ColumnResizerProps {
  columnId: string;
  columnHeader: string;
  currentWidth: number;
  minWidth?: number;
  maxWidth?: number;
  onResize: (columnId: string, nextWidth: number, commitToHistory: boolean) => void;
}

export const ColumnResizer: React.FC<ColumnResizerProps> = ({
  columnId,
  columnHeader,
  currentWidth,
  minWidth = 72,
  maxWidth = 640,
  onResize,
}) => {
  const startXRef = useRef<number>(0);
  const startWidthRef = useRef<number>(currentWidth);
  const latestWidthRef = useRef<number>(currentWidth);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();

      startXRef.current = e.clientX;
      startWidthRef.current = currentWidth;
      latestWidthRef.current = currentWidth;

      const target = e.currentTarget;
      target.setPointerCapture(e.pointerId);

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const delta = moveEvent.clientX - startXRef.current;
        const next = Math.max(minWidth, Math.min(maxWidth, startWidthRef.current + delta));
        latestWidthRef.current = next;
        onResize(columnId, next, false);
      };

      const handlePointerUp = () => {
        target.removeEventListener('pointermove', handlePointerMove);
        target.removeEventListener('pointerup', handlePointerUp);
        target.removeEventListener('pointercancel', handlePointerUp);
        onResize(columnId, latestWidthRef.current, true);
      };

      target.addEventListener('pointermove', handlePointerMove);
      target.addEventListener('pointerup', handlePointerUp);
      target.addEventListener('pointercancel', handlePointerUp);
    },
    [columnId, currentWidth, maxWidth, minWidth, onResize],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const step = e.shiftKey ? 32 : 12;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        onResize(columnId, Math.min(maxWidth, currentWidth + step), true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        onResize(columnId, Math.max(minWidth, currentWidth - step), true);
      } else if (e.key === 'Home') {
        e.preventDefault();
        e.stopPropagation();
        onResize(columnId, minWidth, true);
      } else if (e.key === 'End') {
        e.preventDefault();
        e.stopPropagation();
        onResize(columnId, maxWidth, true);
      }
    },
    [columnId, currentWidth, maxWidth, minWidth, onResize],
  );

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={`Resize ${columnHeader} column`}
      aria-valuenow={Math.round(currentWidth)}
      aria-valuemin={minWidth}
      aria-valuemax={maxWidth}
      onPointerDown={handlePointerDown}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onResize(columnId, 180, true);
      }}
      onKeyDown={handleKeyDown}
      onClick={(e) => e.stopPropagation()}
      className="group absolute top-0 right-0 z-20 flex h-full w-2.5 cursor-col-resize items-center justify-center touch-none select-none focus-visible:outline-none"
    >
      <span
        aria-hidden="true"
        className="h-4/5 w-[2px] rounded-full transition-colors group-hover:bg-[var(--gc-accent-primary)] group-focus-visible:bg-[var(--gc-border-focus)]"
      />
    </div>
  );
};
