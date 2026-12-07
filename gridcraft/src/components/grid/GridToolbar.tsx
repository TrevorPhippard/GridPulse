import React, { useState } from 'react';
import { Columns3, Command, Redo2, RotateCcw, Search, Trash2, Undo2 } from 'lucide-react';
import type { ColumnDef, GridSnapshot, RowId } from '@gridcraft/core';

export interface GridToolbarProps<TData extends Record<string, unknown>> {
  snapshot: GridSnapshot<TData>;
  columns: readonly ColumnDef<TData>[];
  onGlobalQueryChange: (q: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClearFilters: () => void;
  onToggleColumnVisibility: (columnId: string, visible: boolean) => void;
  onDeleteSelected?: ((ids: readonly RowId[]) => void) | undefined;
  onOpenCommandPalette?: (() => void) | undefined;
  extraActions?: React.ReactNode;
}

export function GridToolbar<TData extends Record<string, unknown>>({
  snapshot,
  columns,
  onGlobalQueryChange,
  onUndo,
  onRedo,
  onClearFilters,
  onToggleColumnVisibility,
  onDeleteSelected,
  onOpenCommandPalette,
  extraActions,
}: GridToolbarProps<TData>): React.ReactElement {
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const selectedCount = snapshot.selectedRowIds.size;
  const hasFilters = snapshot.filters.length > 0 || snapshot.globalQuery.trim().length > 0;

  return (
    <div
      role="region"
      aria-label="Grid controls"
      className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2"
      style={{
        backgroundColor: 'var(--gc-bg-surface)',
        borderColor: 'var(--gc-border-subtle)',
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5"
            style={{ color: 'var(--gc-text-muted)' }}
          />
          <input
            type="search"
            aria-label="Search all rows"
            placeholder="Filter rows..."
            value={snapshot.globalQuery}
            onChange={(e) => onGlobalQueryChange(e.target.value)}
            className="h-8 w-56 rounded-md border pr-2.5 pl-8 text-xs focus-visible:outline-none"
            style={{
              backgroundColor: 'var(--gc-bg-subtle)',
              borderColor: 'var(--gc-border-strong)',
              color: 'var(--gc-text-primary)',
            }}
          />
        </div>

        <span
          className="text-xs tabular-nums"
          style={{ color: 'var(--gc-text-secondary)' }}
        >
          {snapshot.processedRows.length.toLocaleString()} of {snapshot.rawRows.length.toLocaleString()} rows
        </span>

        {hasFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition-colors"
            style={{
              borderColor: 'var(--gc-border-strong)',
              color: 'var(--gc-text-accent)',
              backgroundColor: 'var(--gc-accent-soft)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset filters
          </button>
        )}

        {selectedCount > 0 && onDeleteSelected && (
          <button
            type="button"
            onClick={() => onDeleteSelected(Array.from(snapshot.selectedRowIds))}
            className="inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--gc-status-danger-bg)',
              color: 'var(--gc-status-danger-fg)',
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete ({selectedCount})
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={!snapshot.canUndo}
          onClick={onUndo}
          title={snapshot.undoLabel ? `Undo: ${snapshot.undoLabel}` : 'Undo'}
          aria-label={snapshot.undoLabel ? `Undo ${snapshot.undoLabel}` : 'Undo'}
          className="inline-flex h-8 items-center gap-1 rounded-md border px-2 text-xs font-medium disabled:opacity-40"
          style={{
            borderColor: 'var(--gc-border-strong)',
            color: 'var(--gc-text-primary)',
            backgroundColor: 'var(--gc-bg-surface)',
          }}
        >
          <Undo2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Undo</span>
        </button>

        <button
          type="button"
          disabled={!snapshot.canRedo}
          onClick={onRedo}
          title={snapshot.redoLabel ? `Redo: ${snapshot.redoLabel}` : 'Redo'}
          aria-label={snapshot.redoLabel ? `Redo ${snapshot.redoLabel}` : 'Redo'}
          className="inline-flex h-8 items-center gap-1 rounded-md border px-2 text-xs font-medium disabled:opacity-40"
          style={{
            borderColor: 'var(--gc-border-strong)',
            color: 'var(--gc-text-primary)',
            backgroundColor: 'var(--gc-bg-surface)',
          }}
        >
          <Redo2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Redo</span>
        </button>

        <div className="relative">
          <button
            type="button"
            aria-expanded={colMenuOpen}
            onClick={() => setColMenuOpen((prev) => !prev)}
            className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium"
            style={{
              borderColor: 'var(--gc-border-strong)',
              color: 'var(--gc-text-primary)',
              backgroundColor: 'var(--gc-bg-surface)',
            }}
          >
            <Columns3 className="h-3.5 w-3.5" />
            <span>Columns</span>
          </button>

          {colMenuOpen && (
            <div
              role="menu"
              aria-label="Toggle columns"
              className="fixed right-4 z-50 mt-1 w-52 rounded-lg border p-2 shadow-lg"
              style={{
                backgroundColor: 'var(--gc-bg-elevated)',
                borderColor: 'var(--gc-border-strong)',
                color: 'var(--gc-text-primary)',
                boxShadow: 'var(--gc-shadow-overlay)',
              }}
            >
              {columns.map((col) => {
                const isVisible = snapshot.visibleColumns.some((m) => m.column.id === col.id);
                return (
                  <label
                    key={col.id}
                    className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:opacity-90"
                  >
                    <input
                      type="checkbox"
                      checked={isVisible}
                      onChange={(e) => onToggleColumnVisibility(col.id, e.target.checked)}
                      style={{ accentColor: 'var(--gc-accent-primary)' }}
                    />
                    <span className="truncate">{col.header}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {onOpenCommandPalette && (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium"
            style={{
              borderColor: 'var(--gc-border-strong)',
              color: 'var(--gc-text-primary)',
              backgroundColor: 'var(--gc-bg-subtle)',
            }}
          >
            <Command className="h-3.5 w-3.5" />
            <span>Cmd+K</span>
          </button>
        )}

        {extraActions}
      </div>
    </div>
  );
}
