import { describe, expect, it } from 'vitest';
import { GridEngine, resolveGridKeyIntent, type ColumnDef } from '@gridcraft/core';

interface DealRow {
  id: string;
  account: string;
  arr: number;
  status: string;
  [key: string]: unknown;
}

const sampleRows: DealRow[] = [
  { id: '1', account: 'Northstar Cloud', arr: 120_000, status: 'Active' },
  { id: '2', account: 'Aether Labs', arr: 450_000, status: 'Expansion' },
  { id: '3', account: 'Vanguard Systems', arr: 80_000, status: 'At Risk' },
  { id: '4', account: 'Helios Dynamics', arr: 240_000, status: 'Active' },
];

const sampleColumns: ColumnDef<DealRow>[] = [
  { id: 'id', header: 'ID', accessorKey: 'id', editable: false },
  {
    id: 'account',
    header: 'Account',
    accessorKey: 'account',
    validate: (val) => (String(val ?? '').trim().length === 0 ? 'Required' : null),
  },
  { id: 'arr', header: 'ARR', accessorKey: 'arr', dataType: 'number' },
  { id: 'status', header: 'Status', accessorKey: 'status', dataType: 'text' },
];

describe('GridEngine headless state, sorting, filtering & undo/redo', () => {
  it('sorts ascending, descending, and clears sort with undo/redo support', () => {
    const engine = new GridEngine({
      rows: sampleRows,
      columns: sampleColumns,
      getRowId: (r) => r.id,
    });

    engine.toggleSort('arr');
    expect(engine.getSnapshot().processedRows.map((r) => r.id)).toEqual(['3', '1', '4', '2']);

    engine.toggleSort('arr');
    expect(engine.getSnapshot().processedRows.map((r) => r.id)).toEqual(['2', '4', '1', '3']);

    engine.toggleSort('arr');
    expect(engine.getSnapshot().processedRows.map((r) => r.id)).toEqual(['1', '2', '3', '4']);
    expect(engine.getSnapshot().canUndo).toBe(true);

    engine.undo();
    expect(engine.getSnapshot().processedRows.map((r) => r.id)).toEqual(['2', '4', '1', '3']);

    engine.redo();
    expect(engine.getSnapshot().processedRows.map((r) => r.id)).toEqual(['1', '2', '3', '4']);
  });

  it('applies multi-column filters and global search query', () => {
    const engine = new GridEngine({
      rows: sampleRows,
      columns: sampleColumns,
      getRowId: (r) => r.id,
    });

    engine.setColumnFilter({ columnId: 'arr', operator: 'gte', value: 100_000 }, 'arr');
    expect(engine.getSnapshot().processedRows.map((r) => r.id)).toEqual(['1', '2', '4']);

    engine.setGlobalQuery('cloud');
    expect(engine.getSnapshot().processedRows.map((r) => r.id)).toEqual(['1']);

    engine.clearAllFilters();
    expect(engine.getSnapshot().processedRows).toHaveLength(4);
  });

  it('supports inline editing with validation and command history undo/redo', () => {
    const engine = new GridEngine({
      rows: sampleRows,
      columns: sampleColumns,
      getRowId: (r) => r.id,
    });

    expect(engine.startEditing(0, 1)).toBe(true);
    engine.updateDraftValue('   ');
    expect(engine.commitEdit()).toBe(false);
    expect(engine.getSnapshot().editingCell?.error).toBe('Required');

    engine.updateDraftValue('Northstar Global');
    expect(engine.commitEdit()).toBe(true);
    expect(engine.getSnapshot().processedRows[0]?.account).toBe('Northstar Global');

    engine.undo();
    expect(engine.getSnapshot().processedRows[0]?.account).toBe('Northstar Cloud');

    engine.redo();
    expect(engine.getSnapshot().processedRows[0]?.account).toBe('Northstar Global');
  });

  it('clamps keyboard navigation coordinates safely within grid bounds', () => {
    const downIntent = resolveGridKeyIntent({
      key: 'ArrowDown',
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
      current: { rowIndex: 3, colIndex: 1 },
      rowCount: 4,
      colCount: 4,
      pageSize: 10,
    });
    expect(downIntent).toEqual({ type: 'MOVE', coord: { rowIndex: 3, colIndex: 1 } });

    const pageDownIntent = resolveGridKeyIntent({
      key: 'PageDown',
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
      current: { rowIndex: 1, colIndex: 2 },
      rowCount: 100,
      colCount: 5,
      pageSize: 12,
    });
    expect(pageDownIntent).toEqual({ type: 'MOVE', coord: { rowIndex: 13, colIndex: 2 } });

    const undoIntent = resolveGridKeyIntent({
      key: 'z',
      ctrlKey: true,
      metaKey: false,
      shiftKey: false,
      current: { rowIndex: 0, colIndex: 0 },
      rowCount: 4,
      colCount: 4,
      pageSize: 10,
    });
    expect(undoIntent).toEqual({ type: 'UNDO' });
  });
});
