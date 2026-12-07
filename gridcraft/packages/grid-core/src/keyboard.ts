import type { CellCoord } from './types';

export interface GridNavigationKeyInput {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  current: CellCoord;
  rowCount: number;
  colCount: number;
  pageSize: number;
}

export type GridNavigationIntent =
  | { type: 'MOVE'; coord: CellCoord }
  | { type: 'START_EDIT' }
  | { type: 'TOGGLE_ROW_SELECTION' }
  | { type: 'SELECT_ALL' }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'NONE' };

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.max(min, Math.min(max, value));
}

export function resolveGridKeyIntent(input: GridNavigationKeyInput): GridNavigationIntent {
  const { key, ctrlKey, metaKey, shiftKey, current, rowCount, colCount, pageSize } = input;
  const mod = ctrlKey || metaKey;

  if (mod && key.toLowerCase() === 'z') {
    return shiftKey ? { type: 'REDO' } : { type: 'UNDO' };
  }

  if (mod && key.toLowerCase() === 'y') {
    return { type: 'REDO' };
  }

  if (mod && key.toLowerCase() === 'a') {
    return { type: 'SELECT_ALL' };
  }

  if (rowCount <= 0 || colCount <= 0) {
    return { type: 'NONE' };
  }

  const maxRow = rowCount - 1;
  const maxCol = colCount - 1;

  switch (key) {
    case 'ArrowUp':
      return {
        type: 'MOVE',
        coord: {
          rowIndex: mod ? 0 : clamp(current.rowIndex - 1, 0, maxRow),
          colIndex: clamp(current.colIndex, 0, maxCol),
        },
      };
    case 'ArrowDown':
      return {
        type: 'MOVE',
        coord: {
          rowIndex: mod ? maxRow : clamp(current.rowIndex + 1, 0, maxRow),
          colIndex: clamp(current.colIndex, 0, maxCol),
        },
      };
    case 'ArrowLeft':
      return {
        type: 'MOVE',
        coord: {
          rowIndex: clamp(current.rowIndex, 0, maxRow),
          colIndex: mod ? 0 : clamp(current.colIndex - 1, 0, maxCol),
        },
      };
    case 'ArrowRight':
      return {
        type: 'MOVE',
        coord: {
          rowIndex: clamp(current.rowIndex, 0, maxRow),
          colIndex: mod ? maxCol : clamp(current.colIndex + 1, 0, maxCol),
        },
      };
    case 'Home':
      return {
        type: 'MOVE',
        coord: {
          rowIndex: mod ? 0 : clamp(current.rowIndex, 0, maxRow),
          colIndex: 0,
        },
      };
    case 'End':
      return {
        type: 'MOVE',
        coord: {
          rowIndex: mod ? maxRow : clamp(current.rowIndex, 0, maxRow),
          colIndex: maxCol,
        },
      };
    case 'PageUp':
      return {
        type: 'MOVE',
        coord: {
          rowIndex: clamp(current.rowIndex - Math.max(1, pageSize), 0, maxRow),
          colIndex: clamp(current.colIndex, 0, maxCol),
        },
      };
    case 'PageDown':
      return {
        type: 'MOVE',
        coord: {
          rowIndex: clamp(current.rowIndex + Math.max(1, pageSize), 0, maxRow),
          colIndex: clamp(current.colIndex, 0, maxCol),
        },
      };
    case 'Enter':
    case 'F2':
      return { type: 'START_EDIT' };
    case ' ':
      if (shiftKey) {
        return { type: 'TOGGLE_ROW_SELECTION' };
      }
      return { type: 'NONE' };
    default:
      return { type: 'NONE' };
  }
}
