import { describe, expect, it } from 'vitest';
import {
  computeColumnLayout,
  computeFixedRowVirtualRange,
  computeHorizontalColumnRange,
  type ColumnDef,
} from '@gridcraft/core';

describe('Virtualizer window calculations', () => {
  it('computes exact row window and total height for 50,000 rows', () => {
    const range = computeFixedRowVirtualRange({
      rowCount: 50_000,
      rowHeight: 40,
      scrollTop: 20_000,
      viewportHeight: 400,
      overscan: 5,
    });

    expect(range.totalSize).toBe(2_000_000);
    expect(range.startIndex).toBe(500);
    expect(range.endIndex).toBe(510);
    expect(range.overscanStartIndex).toBe(495);
    expect(range.overscanEndIndex).toBe(515);
    expect(range.offsetBefore).toBe(495 * 40);
    expect(range.offsetAfter).toBe(2_000_000 - 495 * 40 - 21 * 40);
  });

  it('handles empty datasets cleanly', () => {
    const empty = computeFixedRowVirtualRange({
      rowCount: 0,
      rowHeight: 40,
      scrollTop: 0,
      viewportHeight: 400,
    });
    expect(empty.totalSize).toBe(0);
    expect(empty.endIndex).toBe(-1);
  });

  it('orders left-pinned, center, and right-pinned columns with sticky offsets', () => {
    interface Row {
      [key: string]: unknown;
      id: string;
      c1: string;
      c2: string;
      owner: string;
    }

    const cols: ColumnDef<Row>[] = [
      { id: 'c1', header: 'C1', accessorKey: 'c1', width: 150 },
      { id: 'id', header: 'ID', accessorKey: 'id', width: 100, pinned: 'left' },
      { id: 'owner', header: 'Owner', accessorKey: 'owner', width: 140, pinned: 'right' },
      { id: 'c2', header: 'C2', accessorKey: 'c2', width: 160 },
    ];

    const layout = computeColumnLayout(cols, new Map());
    expect(layout.metrics.map((m) => m.column.id)).toEqual(['id', 'c1', 'c2', 'owner']);
    expect(layout.leftPinnedWidth).toBe(100);
    expect(layout.rightPinnedWidth).toBe(140);
    expect(layout.metrics[0]?.isLastPinnedLeft).toBe(true);
    expect(layout.metrics[3]?.isFirstPinnedRight).toBe(true);

    const hRange = computeHorizontalColumnRange(layout.metrics, 0, 500, 100, 140, 1);
    expect(hRange.scrollableIndices).toContain(1);
    expect(hRange.scrollableIndices).toContain(2);
  });
});
