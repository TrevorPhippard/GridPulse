import React from 'react';
import type { ColumnMetrics, EditingCellState, RowId } from '@gridcraft/core';
import { GridCell } from './GridCell';
import type { CustomCellRenderer } from './types';

export interface GridRowProps<TData extends Record<string, unknown>> {
  row: TData;
  rowId: RowId;
  rowIndex: number;
  rowHeight: number;
  topOffset: number;
  totalWidth: number;
  visibleColumns: readonly ColumnMetrics[];
  scrollableIndices: readonly number[];
  leftSpacerWidth: number;
  rightSpacerWidth: number;
  isSelected: boolean;
  focusedColIndex: number | null;
  editingRowId: RowId | null;
  editingState: EditingCellState | null;
  enableSelection: boolean;
  renderCell?: Partial<Record<string, CustomCellRenderer<TData>>> | undefined;
  onToggleRowSelection: (rowId: RowId) => void;
  onFocusCell: (rowIndex: number, colIndex: number) => void;
  onStartEdit: (rowIndex: number, colIndex: number) => void;
  onChangeDraft: (value: unknown) => void;
  onCommitEdit: () => void;
  onCancelEdit: () => void;
}

export function GridRow<TData extends Record<string, unknown>>({
  row,
  rowId,
  rowIndex,
  rowHeight,
  topOffset,
  totalWidth,
  visibleColumns,
  scrollableIndices,
  leftSpacerWidth,
  rightSpacerWidth,
  isSelected,
  focusedColIndex,
  editingRowId,
  editingState,
  enableSelection,
  renderCell,
  onToggleRowSelection,
  onFocusCell,
  onStartEdit,
  onChangeDraft,
  onCommitEdit,
  onCancelEdit,
}: GridRowProps<TData>): React.ReactElement {
  const leftPinned = visibleColumns.filter((m) => m.pinned === 'left');
  const rightPinned = visibleColumns.filter((m) => m.pinned === 'right');

  return (
    <div
      role="row"
      aria-rowindex={rowIndex + 2}
      aria-selected={isSelected}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        transform: `translate3d(0, ${topOffset}px, 0)`,
        height: `${rowHeight}px`,
        minWidth: `${totalWidth + (enableSelection ? 44 : 0)}px`,
        backgroundColor: isSelected ? 'var(--gc-bg-row-selected)' : 'var(--gc-bg-surface)',
      }}
      className="flex items-stretch"
    >
      {enableSelection && (
        <div
          role="gridcell"
          aria-colindex={1}
          style={{
            position: 'sticky',
            left: 0,
            width: '44px',
            minWidth: '44px',
            height: `${rowHeight}px`,
            zIndex: 16,
            backgroundColor: isSelected ? 'var(--gc-bg-row-selected)' : 'var(--gc-bg-pinned)',
            borderColor: 'var(--gc-border-subtle)',
          }}
          className="flex shrink-0 items-center justify-center border-r border-b"
        >
          <input
            type="checkbox"
            checked={isSelected}
            aria-label={`Select row ${rowIndex + 1}`}
            onChange={() => onToggleRowSelection(rowId)}
            className="h-4 w-4 cursor-pointer rounded"
            style={{ accentColor: 'var(--gc-accent-primary)' }}
          />
        </div>
      )}

      {leftPinned.map((metric) => (
        <GridCell
          key={metric.column.id}
          row={row}
          rowIndex={rowIndex}
          colIndex={metric.index}
          metric={metric}
          rowHeight={rowHeight}
          isSelected={isSelected}
          isFocused={focusedColIndex === metric.index}
          editingState={
            editingRowId === rowId && editingState?.columnId === metric.column.id
              ? editingState
              : null
          }
          customRenderer={renderCell?.[metric.column.id]}
          onFocusCell={onFocusCell}
          onStartEdit={onStartEdit}
          onChangeDraft={onChangeDraft}
          onCommitEdit={onCommitEdit}
          onCancelEdit={onCancelEdit}
        />
      ))}

      {leftSpacerWidth > 0 && (
        <div
          aria-hidden="true"
          style={{ width: `${leftSpacerWidth}px`, minWidth: `${leftSpacerWidth}px` }}
          className="shrink-0"
        />
      )}

      {scrollableIndices.map((colIdx) => {
        const metric = visibleColumns[colIdx];
        if (!metric) return null;
        return (
          <GridCell
            key={metric.column.id}
            row={row}
            rowIndex={rowIndex}
            colIndex={metric.index}
            metric={metric}
            rowHeight={rowHeight}
            isSelected={isSelected}
            isFocused={focusedColIndex === metric.index}
            editingState={
              editingRowId === rowId && editingState?.columnId === metric.column.id
                ? editingState
                : null
            }
            customRenderer={renderCell?.[metric.column.id]}
            onFocusCell={onFocusCell}
            onStartEdit={onStartEdit}
            onChangeDraft={onChangeDraft}
            onCommitEdit={onCommitEdit}
            onCancelEdit={onCancelEdit}
          />
        );
      })}

      {rightSpacerWidth > 0 && (
        <div
          aria-hidden="true"
          style={{ width: `${rightSpacerWidth}px`, minWidth: `${rightSpacerWidth}px` }}
          className="shrink-0"
        />
      )}

      {rightPinned.map((metric) => (
        <GridCell
          key={metric.column.id}
          row={row}
          rowIndex={rowIndex}
          colIndex={metric.index}
          metric={metric}
          rowHeight={rowHeight}
          isSelected={isSelected}
          isFocused={focusedColIndex === metric.index}
          editingState={
            editingRowId === rowId && editingState?.columnId === metric.column.id
              ? editingState
              : null
          }
          customRenderer={renderCell?.[metric.column.id]}
          onFocusCell={onFocusCell}
          onStartEdit={onStartEdit}
          onChangeDraft={onChangeDraft}
          onCommitEdit={onCommitEdit}
          onCancelEdit={onCancelEdit}
        />
      ))}
    </div>
  );
}
