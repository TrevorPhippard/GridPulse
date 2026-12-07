import React, { useEffect, useRef } from 'react';
import type { ColumnDef, EditingCellState } from '@gridcraft/core';

export interface InlineCellEditorProps<TData extends Record<string, unknown>> {
  column: ColumnDef<TData>;
  editingState: EditingCellState;
  onChangeDraft: (value: unknown) => void;
  onCommit: () => void;
  onCancel: () => void;
}

export function InlineCellEditor<TData extends Record<string, unknown>>({
  column,
  editingState,
  onChangeDraft,
  onCommit,
  onCancel,
}: InlineCellEditorProps<TData>): React.ReactElement {
  const inputRef = useRef<HTMLInputElement | HTMLSelectElement | null>(null);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.focus();
    if (el instanceof HTMLInputElement && el.type === 'text') {
      el.select();
    }
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      onCommit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onCancel();
    } else if (e.key === 'Tab') {
      e.stopPropagation();
      onCommit();
    } else {
      e.stopPropagation();
    }
  };

  const commonClass = 'h-full w-full px-2 text-sm font-medium focus:outline-none';
  const commonStyle: React.CSSProperties = {
    backgroundColor: 'var(--gc-bg-surface)',
    color: 'var(--gc-text-primary)',
    boxShadow: editingState.error
      ? 'inset 0 0 0 2px var(--gc-status-danger-fg)'
      : 'inset 0 0 0 2px var(--gc-border-focus)',
  };

  if (column.dataType === 'select' && column.options && column.options.length > 0) {
    return (
      <div className="relative flex h-full w-full items-center">
        <select
          ref={(node) => {
            inputRef.current = node;
          }}
          aria-label={`Edit ${column.header}`}
          aria-invalid={Boolean(editingState.error)}
          value={String(editingState.draftValue ?? '')}
          onChange={(e) => {
            onChangeDraft(e.target.value);
          }}
          onBlur={onCommit}
          onKeyDown={handleKeyDown}
          className={commonClass}
          style={commonStyle}
        >
          {column.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {editingState.error && (
          <span
            role="alert"
            className="pointer-events-none absolute top-full left-0 z-40 mt-0.5 rounded px-2 py-0.5 text-xs font-medium shadow-md"
            style={{
              backgroundColor: 'var(--gc-status-danger-bg)',
              color: 'var(--gc-status-danger-fg)',
            }}
          >
            {editingState.error}
          </span>
        )}
      </div>
    );
  }

  const inputType =
    column.dataType === 'number' || column.dataType === 'currency' ? 'number' : 'text';

  return (
    <div className="relative flex h-full w-full items-center">
      <input
        ref={(node) => {
          inputRef.current = node;
        }}
        type={inputType}
        step={column.dataType === 'currency' ? '0.01' : 'any'}
        aria-label={`Edit ${column.header}`}
        aria-invalid={Boolean(editingState.error)}
        value={String(editingState.draftValue ?? '')}
        onChange={(e) => {
          const raw = e.target.value;
          if (inputType === 'number') {
            onChangeDraft(raw === '' ? '' : Number(raw));
          } else {
            onChangeDraft(raw);
          }
        }}
        onBlur={onCommit}
        onKeyDown={handleKeyDown}
        className={commonClass}
        style={commonStyle}
      />
      {editingState.error && (
        <span
          role="alert"
          className="pointer-events-none absolute top-full left-0 z-40 mt-0.5 rounded px-2 py-0.5 text-xs font-medium shadow-md"
          style={{
            backgroundColor: 'var(--gc-status-danger-bg)',
            color: 'var(--gc-status-danger-fg)',
          }}
        >
          {editingState.error}
        </span>
      )}
    </div>
  );
}
