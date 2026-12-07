import type { ColumnDef, ColumnMetrics, VirtualRange } from './types';

export interface FixedRowVirtualizerInput {
  rowCount: number;
  rowHeight: number;
  scrollTop: number;
  viewportHeight: number;
  overscan?: number;
}

export function computeFixedRowVirtualRange({
  rowCount,
  rowHeight,
  scrollTop,
  viewportHeight,
  overscan = 6,
}: FixedRowVirtualizerInput): VirtualRange {
  if (rowCount <= 0 || rowHeight <= 0) {
    return {
      startIndex: 0,
      endIndex: -1,
      overscanStartIndex: 0,
      overscanEndIndex: -1,
      offsetBefore: 0,
      offsetAfter: 0,
      totalSize: 0,
    };
  }

  const totalSize = rowCount * rowHeight;
  const clampedScrollTop = Math.max(0, Math.min(scrollTop, Math.max(0, totalSize - viewportHeight)));
  const visibleCount = Math.ceil(Math.max(viewportHeight, rowHeight) / rowHeight);

  const startIndex = Math.min(rowCount - 1, Math.floor(clampedScrollTop / rowHeight));
  const endIndex = Math.min(rowCount - 1, startIndex + visibleCount);

  const overscanStartIndex = Math.max(0, startIndex - overscan);
  const overscanEndIndex = Math.min(rowCount - 1, endIndex + overscan);

  const offsetBefore = overscanStartIndex * rowHeight;
  const renderedCount = overscanEndIndex - overscanStartIndex + 1;
  const offsetAfter = Math.max(0, totalSize - offsetBefore - renderedCount * rowHeight);

  return {
    startIndex,
    endIndex,
    overscanStartIndex,
    overscanEndIndex,
    offsetBefore,
    offsetAfter,
    totalSize,
  };
}

export interface ColumnLayoutResult {
  metrics: ColumnMetrics[];
  totalWidth: number;
  leftPinnedWidth: number;
  rightPinnedWidth: number;
}

export function computeColumnLayout<TData extends Record<string, unknown>>(
  columns: readonly ColumnDef<TData>[],
  columnWidths: ReadonlyMap<string, number>,
): ColumnLayoutResult {
  const active = columns.filter((col) => !col.hidden);
  const leftCols = active.filter((c) => c.pinned === 'left');
  const centerCols = active.filter((c) => !c.pinned);
  const rightCols = active.filter((c) => c.pinned === 'right');

  const ordered = [...leftCols, ...centerCols, ...rightCols];
  const metrics: ColumnMetrics[] = [];

  let runningLeft = 0;
  let leftPinnedWidth = 0;

  for (let i = 0; i < ordered.length; i++) {
    const col = ordered[i]!;
    const width = columnWidths.get(col.id) ?? col.width ?? 160;
    const pinned = col.pinned ?? null;
    const isLastPinnedLeft = pinned === 'left' && i === leftCols.length - 1;
    const isFirstPinnedRight = pinned === 'right' && i === leftCols.length + centerCols.length;

    metrics.push({
      column: col as ColumnDef<Record<string, unknown>>,
      index: i,
      width,
      left: runningLeft,
      pinned,
      pinnedOffset: pinned === 'left' ? leftPinnedWidth : undefined,
      isLastPinnedLeft,
      isFirstPinnedRight,
    });

    if (pinned === 'left') {
      leftPinnedWidth += width;
    }
    runningLeft += width;
  }

  let rightPinnedWidth = 0;
  for (let i = metrics.length - 1; i >= 0; i--) {
    const item = metrics[i]!;
    if (item.pinned === 'right') {
      item.pinnedOffset = rightPinnedWidth;
      rightPinnedWidth += item.width;
    }
  }

  return {
    metrics,
    totalWidth: runningLeft,
    leftPinnedWidth,
    rightPinnedWidth,
  };
}

export interface HorizontalVirtualRange {
  startColIndex: number;
  endColIndex: number;
  scrollableIndices: number[];
  leftSpacerWidth: number;
  rightSpacerWidth: number;
}

export function computeHorizontalColumnRange(
  metrics: readonly ColumnMetrics[],
  scrollLeft: number,
  viewportWidth: number,
  leftPinnedWidth: number,
  rightPinnedWidth: number,
  overscanCols = 2,
): HorizontalVirtualRange {
  const centerMetrics = metrics.filter((m) => m.pinned === null);
  if (centerMetrics.length === 0) {
    return {
      startColIndex: 0,
      endColIndex: -1,
      scrollableIndices: [],
      leftSpacerWidth: 0,
      rightSpacerWidth: 0,
    };
  }

  const availableViewport = Math.max(120, viewportWidth - leftPinnedWidth - rightPinnedWidth);
  const viewStart = leftPinnedWidth + scrollLeft;
  const viewEnd = viewStart + availableViewport;

  let firstVisible = centerMetrics.length - 1;
  let lastVisible = 0;

  for (let i = 0; i < centerMetrics.length; i++) {
    const m = centerMetrics[i]!;
    const colStart = m.left;
    const colEnd = m.left + m.width;
    if (colEnd >= viewStart && colStart <= viewEnd) {
      firstVisible = Math.min(firstVisible, i);
      lastVisible = Math.max(lastVisible, i);
    }
  }

  if (firstVisible > lastVisible) {
    firstVisible = 0;
    lastVisible = centerMetrics.length - 1;
  }

  const start = Math.max(0, firstVisible - overscanCols);
  const end = Math.min(centerMetrics.length - 1, lastVisible + overscanCols);

  let leftSpacerWidth = 0;
  for (let i = 0; i < start; i++) {
    leftSpacerWidth += centerMetrics[i]!.width;
  }

  let rightSpacerWidth = 0;
  for (let i = end + 1; i < centerMetrics.length; i++) {
    rightSpacerWidth += centerMetrics[i]!.width;
  }

  const scrollableIndices: number[] = [];
  for (let i = start; i <= end; i++) {
    scrollableIndices.push(centerMetrics[i]!.index);
  }

  return {
    startColIndex: start,
    endColIndex: end,
    scrollableIndices,
    leftSpacerWidth,
    rightSpacerWidth,
  };
}
