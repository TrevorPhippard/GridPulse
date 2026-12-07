import React, { useEffect, useRef } from 'react';
import type { ColumnDef, ColumnMetrics, EditingCellState } from '@gridcraft/core';
import { InlineCellEditor } from './InlineCellEditor';
import type { CustomCellRenderer } from './types';

export interface GridCellProps<TData extends Record<string, unknown>> {
  row: TData;
  rowIndex: number;
  colIndex: number;
  metric: ColumnMetrics;
  rowHeight: number;
  isSelected: boolean;
  isFocused: boolean;
  editingState: EditingCellState | null;
  customRenderer?: CustomCellRenderer<TData> | undefined;
  onFocusCell: (rowIndex: number, colIndex: number) => void;
  onStartEdit: (rowIndex: number, colIndex: number) => void;
  onChangeDraft: (value: unknown) => void;
  onCommitEdit: () => void;
  onCancelEdit: () => void;
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('en-US');

function formatDefaultValue<TData extends Record<string, unknown>>(
  col: ColumnDef<TData>,
  value: unknown,
): string {
  if (value === null || value === undefined) return '';
  if (col.dataType === 'currency' && typeof value === 'number') {
    return currencyFormatter.format(value);
  }
  if (col.dataType === 'number' && typeof value === 'number') {
    return numberFormatter.format(value);
  }
  if (col.dataType === 'select' && col.options) {
    const matched = col.options.find((o) => o.value === String(value));
    if (matched) return matched.label;
  }
  if (col.dataType === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  return String(value);
}

export function GridCell<TData extends Record<string, unknown>>({
  row,
  rowIndex,
  colIndex,
  metric,
  rowHeight,
  isSelected,
  isFocused,
  editingState,
  customRenderer,
  onFocusCell,
  onStartEdit,
  onChangeDraft,
  onCommitEdit,
  onCancelEdit,
}: GridCellProps<TData>): React.ReactElement {
  const cellRef = useRef<HTMLDivElement | null>(null);
  const col = metric.column as ColumnDef<TData>;
  const value = col.accessorFn ? col.accessorFn(row) : row[col.accessorKey];
  const isEditingThisCell = editingState !== null && editingState.columnId === col.id;

  useEffect(() => {
    if (isFocused && !isEditingThisCell && cellRef.current) {
      if (document.activeElement !== cellRef.current) {
        cellRef.current.focus({ preventScroll: true });
      }
    }
  }, [isFocused, isEditingThisCell]);

  const rowBg = isSelected ? 'var(--gc-bg-row-selected)' : 'var(--gc-bg-surface)';
  const cellBg = metric.pinned
    ? isSelected
      ? 'var(--gc-bg-row-selected)'
      : 'var(--gc-bg-pinned)'
    : rowBg;

  const style: React.CSSProperties = {
    width: `${metric.width}px`,
    minWidth: `${metric.width}px`,
    maxWidth: `${metric.width}px`,
    height: `${rowHeight}px`,
    backgroundColor: cellBg,
    color: 'var(--gc-text-primary)',
    borderColor:
      metric.isLastPinnedLeft || metric.isFirstPinnedRight
        ? 'var(--gc-border-pinned)'
        : 'var(--gc-border-subtle)',
    boxShadow: isFocused
      ? 'inset 0 0 0 2px var(--gc-border-focus)'
      : metric.isLastPinnedLeft
        ? 'var(--gc-shadow-pinned-left)'
        : metric.isFirstPinnedRight
          ? 'var(--gc-shadow-pinned-right)'
          : undefined,
    zIndex: metric.pinned ? 15 : isFocused ? 5 : 1,
  };

  if (metric.pinned === 'left') {
    style.position = 'sticky';
    style.left = `${metric.pinnedOffset ?? 0}px`;
  } else if (metric.pinned === 'right') {
    style.position = 'sticky';
    style.right = `${metric.pinnedOffset ?? 0}px`;
  } else {
    style.position = 'relative';
  }

  const isNumericAlign = col.dataType === 'number' || col.dataType === 'currency';

  return (
    <div
      ref={cellRef}
      role="gridcell"
      aria-colindex={colIndex + 1}
      aria-selected={isFocused}
      tabIndex={isFocused ? 0 : -1}
      data-row-index={rowIndex}
      data-col-index={colIndex}
      onMouseDown={() => onFocusCell(rowIndex, colIndex)}
      onDoubleClick={() => {
        if (col.editable !== false) {
          onStartEdit(rowIndex, colIndex);
        }
      }}
      style={style}
      className={`flex shrink-0 items-center border-r border-b text-sm select-none focus:outline-none ${
        isNumericAlign ? 'justify-end' : 'justify-start'
      } ${metric.isLastPinnedLeft ? 'border-r-2' : ''} ${metric.isFirstPinnedRight ? 'border-l-2' : ''}`}
    >
      {isEditingThisCell && editingState ? (
        <InlineCellEditor
          column={col}
          editingState={editingState}
          onChangeDraft={onChangeDraft}
          onCommit={onCommitEdit}
          onCancel={onCancelEdit}
        />
      ) : customRenderer ? (
        <div className="h-full w-full overflow-hidden px-2.5 flex items-center">
          {customRenderer({
            row,
            rowIndex,
            column: col,
            value,
            isSelected,
            isFocused,
            isEditing: false,
          })}
        </div>
      ) : (
        <span
          className={`truncate px-2.5 ${isNumericAlign ? 'tabular-nums' : ''}`}
          title={formatDefaultValue(col, value)}
        >
          {formatDefaultValue(col, value)}
        </span>
      )}
    </div>
  );
}
