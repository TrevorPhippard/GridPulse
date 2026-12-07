import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeFixedRowVirtualRange,
  computeHorizontalColumnRange,
  resolveGridKeyIntent,
  type ColumnFilter,
  type PinPosition,
  type RowId,
} from '@gridcraft/core';
import { useGridEngine } from '../../hooks/useGridEngine';
import { useUrlGridSync } from '../../hooks/useUrlGridSync';
import { GridHeaderCell } from './GridHeaderCell';
import { GridRow } from './GridRow';
import { GridToolbar } from './GridToolbar';
import type { DataGridProps } from './types';

export function DataGrid<TData extends Record<string, unknown>>({
  id = 'gridcraft-data-grid',
  ariaLabel,
  rows,
  columns,
  getRowId,
  rowHeight = 40,
  headerHeight = 44,
  height = 560,
  overscanRows = 6,
  enableSelection = true,
  renderCell,
  onDeleteSelected,
  onOpenCommandPalette,
  extraToolbarActions,
}: DataGridProps<TData>): React.ReactElement {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [viewportSize, setViewportSize] = useState({ width: 1024, height: 520 });

  const { engine, snapshot } = useGridEngine({
    rows,
    columns,
    getRowId,
  });

  const allColumnIds = useMemo(() => columns.map((c) => c.id), [columns]);
  useUrlGridSync(engine, allColumnIds);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const updateSize = () => {
      setViewportSize({
        width: el.clientWidth || 1024,
        height: Math.max(rowHeight * 2, (el.clientHeight || 520) - headerHeight),
      });
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(el);
      return () => ro.disconnect();
    }

    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [headerHeight, rowHeight]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    setScrollTop(target.scrollTop);
    setScrollLeft(target.scrollLeft);
  }, []);

  const rowVirtual = useMemo(
    () =>
      computeFixedRowVirtualRange({
        rowCount: snapshot.processedRows.length,
        rowHeight,
        scrollTop,
        viewportHeight: viewportSize.height,
        overscan: overscanRows,
      }),
    [snapshot.processedRows.length, rowHeight, scrollTop, viewportSize.height, overscanRows],
  );

  const leftPinnedWidth = useMemo(
    () =>
      snapshot.visibleColumns
        .filter((m) => m.pinned === 'left')
        .reduce((acc, m) => acc + m.width, 0) + (enableSelection ? 44 : 0),
    [snapshot.visibleColumns, enableSelection],
  );

  const rightPinnedWidth = useMemo(
    () =>
      snapshot.visibleColumns
        .filter((m) => m.pinned === 'right')
        .reduce((acc, m) => acc + m.width, 0),
    [snapshot.visibleColumns],
  );

  const colVirtual = useMemo(
    () =>
      computeHorizontalColumnRange(
        snapshot.visibleColumns,
        scrollLeft,
        viewportSize.width,
        leftPinnedWidth,
        rightPinnedWidth,
        2,
      ),
    [snapshot.visibleColumns, scrollLeft, viewportSize.width, leftPinnedWidth, rightPinnedWidth],
  );

  const ensureCellInView = useCallback(
    (rowIndex: number, colIndex: number) => {
      const container = scrollContainerRef.current;
      if (!container) return;

      const targetTop = rowIndex * rowHeight;
      const targetBottom = targetTop + rowHeight;
      const visibleTop = container.scrollTop;
      const visibleBottom = visibleTop + container.clientHeight - headerHeight;

      if (targetTop < visibleTop) {
        container.scrollTop = targetTop;
      } else if (targetBottom > visibleBottom) {
        container.scrollTop = Math.max(0, targetBottom - (container.clientHeight - headerHeight));
      }

      const metric = snapshot.visibleColumns[colIndex];
      if (metric && metric.pinned === null) {
        const colLeft = metric.left - leftPinnedWidth;
        const colRight = colLeft + metric.width;
        const availableW = Math.max(120, container.clientWidth - leftPinnedWidth - rightPinnedWidth);
        const curLeft = container.scrollLeft;
        const curRight = curLeft + availableW;

        if (colLeft < curLeft) {
          container.scrollLeft = Math.max(0, colLeft);
        } else if (colRight > curRight) {
          container.scrollLeft = Math.max(0, colRight - availableW);
        }
      }
    },
    [headerHeight, leftPinnedWidth, rightPinnedWidth, rowHeight, snapshot.visibleColumns],
  );

  const handleGridKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (snapshot.editingCell) return;

      const pageSize = Math.max(1, Math.floor(viewportSize.height / rowHeight) - 1);
      const intent = resolveGridKeyIntent({
        key: e.key,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        shiftKey: e.shiftKey,
        current: snapshot.focusedCell,
        rowCount: snapshot.processedRows.length,
        colCount: snapshot.visibleColumns.length,
        pageSize,
      });

      if (intent.type === 'NONE') return;

      e.preventDefault();

      switch (intent.type) {
        case 'MOVE': {
          engine.setFocusedCell(intent.coord);
          ensureCellInView(intent.coord.rowIndex, intent.coord.colIndex);
          break;
        }
        case 'START_EDIT': {
          engine.startEditing(snapshot.focusedCell.rowIndex, snapshot.focusedCell.colIndex);
          break;
        }
        case 'TOGGLE_ROW_SELECTION': {
          const row = snapshot.processedRows[snapshot.focusedCell.rowIndex];
          if (row) {
            engine.toggleRowSelection(getRowId(row));
          }
          break;
        }
        case 'SELECT_ALL': {
          engine.toggleSelectAllFiltered();
          break;
        }
        case 'UNDO': {
          engine.undo();
          break;
        }
        case 'REDO': {
          engine.redo();
          break;
        }
      }
    },
    [
      engine,
      ensureCellInView,
      getRowId,
      rowHeight,
      snapshot.editingCell,
      snapshot.focusedCell,
      snapshot.processedRows,
      snapshot.visibleColumns.length,
      viewportSize.height,
    ],
  );

  const handleDeleteSelected = useCallback(
    async (ids: readonly RowId[]) => {
      if (onDeleteSelected) {
        const confirmed = await onDeleteSelected(ids);
        if (confirmed) {
          engine.deleteSelectedRows();
        }
      } else {
        engine.deleteSelectedRows();
      }
    },
    [engine, onDeleteSelected],
  );

  const leftPinnedCols = useMemo(
    () => snapshot.visibleColumns.filter((m) => m.pinned === 'left'),
    [snapshot.visibleColumns],
  );
  const rightPinnedCols = useMemo(
    () => snapshot.visibleColumns.filter((m) => m.pinned === 'right'),
    [snapshot.visibleColumns],
  );

  const allFilteredSelected =
    snapshot.processedRows.length > 0 &&
    snapshot.processedRows.every((r) => snapshot.selectedRowIds.has(getRowId(r)));

  const renderedRows = useMemo(() => {
    if (rowVirtual.endIndex < rowVirtual.overscanStartIndex) return [];
    const items: React.ReactElement[] = [];
    for (let idx = rowVirtual.overscanStartIndex; idx <= rowVirtual.overscanEndIndex; idx++) {
      const row = snapshot.processedRows[idx];
      if (!row) continue;
      const rowId = getRowId(row);
      items.push(
        <GridRow
          key={String(rowId)}
          row={row}
          rowId={rowId}
          rowIndex={idx}
          rowHeight={rowHeight}
          topOffset={idx * rowHeight}
          totalWidth={snapshot.totalContentWidth}
          visibleColumns={snapshot.visibleColumns}
          scrollableIndices={colVirtual.scrollableIndices}
          leftSpacerWidth={colVirtual.leftSpacerWidth}
          rightSpacerWidth={colVirtual.rightSpacerWidth}
          isSelected={snapshot.selectedRowIds.has(rowId)}
          focusedColIndex={snapshot.focusedCell.rowIndex === idx ? snapshot.focusedCell.colIndex : null}
          editingRowId={snapshot.editingCell?.rowId ?? null}
          editingState={snapshot.editingCell}
          enableSelection={enableSelection}
          renderCell={renderCell}
          onToggleRowSelection={(id) => engine.toggleRowSelection(id)}
          onFocusCell={(rIdx, cIdx) => engine.setFocusedCell({ rowIndex: rIdx, colIndex: cIdx })}
          onStartEdit={(rIdx, cIdx) => engine.startEditing(rIdx, cIdx)}
          onChangeDraft={(val) => engine.updateDraftValue(val)}
          onCommitEdit={() => engine.commitEdit()}
          onCancelEdit={() => engine.cancelEdit()}
        />,
      );
    }
    return items;
  }, [
    colVirtual.leftSpacerWidth,
    colVirtual.rightSpacerWidth,
    colVirtual.scrollableIndices,
    enableSelection,
    engine,
    getRowId,
    renderCell,
    rowHeight,
    rowVirtual.endIndex,
    rowVirtual.overscanStartIndex,
    snapshot.editingCell,
    snapshot.focusedCell.colIndex,
    snapshot.focusedCell.rowIndex,
    snapshot.processedRows,
    snapshot.selectedRowIds,
    snapshot.totalContentWidth,
    snapshot.visibleColumns,
  ]);

  const totalGridWidth = snapshot.totalContentWidth + (enableSelection ? 44 : 0);

  return (
    <div
      className="flex flex-col overflow-hidden rounded-xl border"
      style={{
        backgroundColor: 'var(--gc-bg-surface)',
        borderColor: 'var(--gc-border-strong)',
      }}
    >
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {snapshot.liveAnnouncement}
      </div>

      <GridToolbar
        snapshot={snapshot}
        columns={snapshot.columns}
        onGlobalQueryChange={(q) => engine.setGlobalQuery(q)}
        onUndo={() => engine.undo()}
        onRedo={() => engine.redo()}
        onClearFilters={() => engine.clearAllFilters()}
        onToggleColumnVisibility={(colId, vis) => engine.setColumnVisibility(colId, vis)}
        onDeleteSelected={onDeleteSelected || enableSelection ? handleDeleteSelected : undefined}
        onOpenCommandPalette={onOpenCommandPalette}
        extraActions={extraToolbarActions}
      />

      <div
        ref={scrollContainerRef}
        id={id}
        role="grid"
        aria-label={ariaLabel}
        aria-rowcount={snapshot.processedRows.length + 1}
        aria-colcount={snapshot.visibleColumns.length + (enableSelection ? 1 : 0)}
        onScroll={handleScroll}
        onKeyDown={handleGridKeyDown}
        style={{
          height: typeof height === 'number' ? `${height}px` : height,
          overflow: 'auto',
          position: 'relative',
        }}
        className="w-full"
      >
        <div
          role="row"
          aria-rowindex={1}
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 25,
            height: `${headerHeight}px`,
            minWidth: `${totalGridWidth}px`,
            backgroundColor: 'var(--gc-bg-header)',
          }}
          className="flex items-stretch"
        >
          {enableSelection && (
            <div
              role="columnheader"
              aria-colindex={1}
              style={{
                position: 'sticky',
                left: 0,
                width: '44px',
                minWidth: '44px',
                height: `${headerHeight}px`,
                zIndex: 32,
                backgroundColor: 'var(--gc-bg-pinned)',
                borderColor: 'var(--gc-border-subtle)',
              }}
              className="flex shrink-0 items-center justify-center border-r border-b"
            >
              <input
                type="checkbox"
                checked={allFilteredSelected}
                aria-label="Select all rows"
                onChange={() => engine.toggleSelectAllFiltered()}
                className="h-4 w-4 cursor-pointer rounded"
                style={{ accentColor: 'var(--gc-accent-primary)' }}
              />
            </div>
          )}

          {leftPinnedCols.map((metric) => {
            const sortIdx = snapshot.sorts.findIndex((s) => s.columnId === metric.column.id);
            const filter = snapshot.filters.find((f) => f.columnId === metric.column.id);
            return (
              <GridHeaderCell
                key={metric.column.id}
                metric={metric}
                colIndex={metric.index}
                headerHeight={headerHeight}
                sortDescriptor={sortIdx >= 0 ? snapshot.sorts[sortIdx] : undefined}
                sortRank={sortIdx >= 0 ? sortIdx : null}
                activeFilter={filter}
                onToggleSort={(colId, multi) => engine.toggleSort(colId, multi)}
                onSetFilter={(f: ColumnFilter | null, colId: string) => engine.setColumnFilter(f, colId)}
                onResizeColumn={(colId, w, commit) => engine.resizeColumn(colId, w, commit)}
                onPinColumn={(colId, pin: PinPosition) => engine.setColumnPin(colId, pin)}
              />
            );
          })}

          {colVirtual.leftSpacerWidth > 0 && (
            <div
              aria-hidden="true"
              style={{ width: `${colVirtual.leftSpacerWidth}px`, minWidth: `${colVirtual.leftSpacerWidth}px` }}
              className="shrink-0 border-b"
            />
          )}

          {colVirtual.scrollableIndices.map((colIdx) => {
            const metric = snapshot.visibleColumns[colIdx];
            if (!metric) return null;
            const sortIdx = snapshot.sorts.findIndex((s) => s.columnId === metric.column.id);
            const filter = snapshot.filters.find((f) => f.columnId === metric.column.id);
            return (
              <GridHeaderCell
                key={metric.column.id}
                metric={metric}
                colIndex={metric.index}
                headerHeight={headerHeight}
                sortDescriptor={sortIdx >= 0 ? snapshot.sorts[sortIdx] : undefined}
                sortRank={sortIdx >= 0 ? sortIdx : null}
                activeFilter={filter}
                onToggleSort={(colId, multi) => engine.toggleSort(colId, multi)}
                onSetFilter={(f: ColumnFilter | null, colId: string) => engine.setColumnFilter(f, colId)}
                onResizeColumn={(colId, w, commit) => engine.resizeColumn(colId, w, commit)}
                onPinColumn={(colId, pin: PinPosition) => engine.setColumnPin(colId, pin)}
              />
            );
          })}

          {colVirtual.rightSpacerWidth > 0 && (
            <div
              aria-hidden="true"
              style={{ width: `${colVirtual.rightSpacerWidth}px`, minWidth: `${colVirtual.rightSpacerWidth}px` }}
              className="shrink-0 border-b"
            />
          )}

          {rightPinnedCols.map((metric) => {
            const sortIdx = snapshot.sorts.findIndex((s) => s.columnId === metric.column.id);
            const filter = snapshot.filters.find((f) => f.columnId === metric.column.id);
            return (
              <GridHeaderCell
                key={metric.column.id}
                metric={metric}
                colIndex={metric.index}
                headerHeight={headerHeight}
                sortDescriptor={sortIdx >= 0 ? snapshot.sorts[sortIdx] : undefined}
                sortRank={sortIdx >= 0 ? sortIdx : null}
                activeFilter={filter}
                onToggleSort={(colId, multi) => engine.toggleSort(colId, multi)}
                onSetFilter={(f: ColumnFilter | null, colId: string) => engine.setColumnFilter(f, colId)}
                onResizeColumn={(colId, w, commit) => engine.resizeColumn(colId, w, commit)}
                onPinColumn={(colId, pin: PinPosition) => engine.setColumnPin(colId, pin)}
              />
            );
          })}
        </div>

        <div
          style={{
            position: 'relative',
            height: `${rowVirtual.totalSize}px`,
            width: `${totalGridWidth}px`,
          }}
        >
          {renderedRows.length > 0 ? (
            renderedRows
          ) : (
            <div
              className="flex h-40 items-center justify-center text-sm"
              style={{ color: 'var(--gc-text-muted)' }}
            >
              No matching records found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
