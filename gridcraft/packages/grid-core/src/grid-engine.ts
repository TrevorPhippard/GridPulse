import { CommandHistory } from './command-history';
import { applyRowPipeline } from './pipeline';
import type {
  CellCoord,
  ColumnDef,
  ColumnFilter,
  EditingCellState,
  GridCommand,
  GridSnapshot,
  PinPosition,
  RowId,
  SortDescriptor,
} from './types';
import { computeColumnLayout } from './virtualizer';

interface InternalDocumentState<TData extends Record<string, unknown>> {
  rows: readonly TData[];
  columnWidths: ReadonlyMap<string, number>;
  hiddenColumns: ReadonlySet<string>;
  pinnedColumns: ReadonlyMap<string, PinPosition>;
  sorts: readonly SortDescriptor[];
  filters: readonly ColumnFilter[];
  globalQuery: string;
}

export interface GridEngineOptions<TData extends Record<string, unknown>> {
  rows: readonly TData[];
  columns: readonly ColumnDef<TData>[];
  getRowId: (row: TData) => RowId;
  initialSorts?: readonly SortDescriptor[];
  initialFilters?: readonly ColumnFilter[];
  initialHiddenColumns?: readonly string[];
  maxHistoryDepth?: number;
}

export type GridListener<TData extends Record<string, unknown>> = (
  snapshot: GridSnapshot<TData>,
) => void;

export class GridEngine<TData extends Record<string, unknown>> {
  private readonly getRowId: (row: TData) => RowId;
  private readonly baseColumns: readonly ColumnDef<TData>[];
  private readonly history: CommandHistory<InternalDocumentState<TData>>;
  private readonly listeners = new Set<GridListener<TData>>();

  private doc: InternalDocumentState<TData>;
  private selectedRowIds = new Set<RowId>();
  private focusedCell: CellCoord = { rowIndex: 0, colIndex: 0 };
  private editingCell: EditingCellState | null = null;
  private liveAnnouncement = '';
  private snapshotCache: GridSnapshot<TData>;

  constructor(options: GridEngineOptions<TData>) {
    this.getRowId = options.getRowId;
    this.baseColumns = options.columns;
    this.history = new CommandHistory({ maxDepth: options.maxHistoryDepth ?? 100 });

    const columnWidths = new Map<string, number>();
    const pinnedColumns = new Map<string, PinPosition>();
    const hiddenColumns = new Set<string>(options.initialHiddenColumns ?? []);

    for (const col of options.columns) {
      if (col.width !== undefined) columnWidths.set(col.id, col.width);
      if (col.pinned !== undefined) pinnedColumns.set(col.id, col.pinned);
      if (col.hidden) hiddenColumns.add(col.id);
    }

    this.doc = {
      rows: options.rows,
      columnWidths,
      hiddenColumns,
      pinnedColumns,
      sorts: options.initialSorts ?? [],
      filters: options.initialFilters ?? [],
      globalQuery: '',
    };

    this.snapshotCache = this.buildSnapshot();
  }

  public subscribe = (listener: GridListener<TData>): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): GridSnapshot<TData> => {
    return this.snapshotCache;
  };

  private commit(announcement?: string): void {
    if (announcement !== undefined) {
      this.liveAnnouncement = announcement;
    }
    this.snapshotCache = this.buildSnapshot();
    for (const listener of this.listeners) {
      listener(this.snapshotCache);
    }
  }

  private resolveColumns(): ColumnDef<TData>[] {
    return this.baseColumns.map((col) => {
      const width = this.doc.columnWidths.get(col.id) ?? col.width ?? 160;
      const pinned = this.doc.pinnedColumns.has(col.id)
        ? (this.doc.pinnedColumns.get(col.id) ?? null)
        : (col.pinned ?? null);
      const hidden = this.doc.hiddenColumns.has(col.id);
      return {
        ...col,
        width,
        pinned,
        hidden,
      };
    });
  }

  private buildSnapshot(): GridSnapshot<TData> {
    const resolvedColumns = this.resolveColumns();
    const layout = computeColumnLayout(resolvedColumns, this.doc.columnWidths);
    const processedRows = applyRowPipeline(
      this.doc.rows,
      resolvedColumns,
      this.doc.filters,
      this.doc.globalQuery,
      this.doc.sorts,
    );

    const maxRow = Math.max(0, processedRows.length - 1);
    const maxCol = Math.max(0, layout.metrics.length - 1);
    this.focusedCell = {
      rowIndex: Math.min(this.focusedCell.rowIndex, maxRow),
      colIndex: Math.min(this.focusedCell.colIndex, maxCol),
    };

    return {
      rawRows: this.doc.rows,
      processedRows,
      columns: resolvedColumns,
      visibleColumns: layout.metrics,
      totalContentWidth: layout.totalWidth,
      sorts: this.doc.sorts,
      filters: this.doc.filters,
      globalQuery: this.doc.globalQuery,
      selectedRowIds: new Set(this.selectedRowIds),
      focusedCell: { ...this.focusedCell },
      editingCell: this.editingCell ? { ...this.editingCell } : null,
      canUndo: this.history.canUndo,
      canRedo: this.history.canRedo,
      undoLabel: this.history.peekUndo?.label ?? null,
      redoLabel: this.history.peekRedo?.label ?? null,
      liveAnnouncement: this.liveAnnouncement,
    };
  }

  private executeCommand(command: GridCommand<InternalDocumentState<TData>>, announcement: string): void {
    this.doc = this.history.execute(command, this.doc);
    this.commit(announcement);
  }

  public undo(): boolean {
    const { state, command } = this.history.undo(this.doc);
    if (!command) return false;
    this.doc = state;
    this.editingCell = null;
    this.commit(`Undid: ${command.label}`);
    return true;
  }

  public redo(): boolean {
    const { state, command } = this.history.redo(this.doc);
    if (!command) return false;
    this.doc = state;
    this.editingCell = null;
    this.commit(`Redid: ${command.label}`);
    return true;
  }

  public toggleSort(columnId: string, multiSort = false): void {
    const prevSorts = this.doc.sorts;
    const existing = prevSorts.find((s) => s.columnId === columnId);
    let nextSorts: SortDescriptor[];

    if (!existing) {
      const entry: SortDescriptor = { columnId, direction: 'asc' };
      nextSorts = multiSort ? [...prevSorts, entry] : [entry];
    } else if (existing.direction === 'asc') {
      const updated: SortDescriptor = { columnId, direction: 'desc' };
      nextSorts = multiSort
        ? prevSorts.map((s) => (s.columnId === columnId ? updated : s))
        : [updated];
    } else {
      nextSorts = multiSort ? prevSorts.filter((s) => s.columnId !== columnId) : [];
    }

    const col = this.baseColumns.find((c) => c.id === columnId);
    const label = `Sort by ${col?.header ?? columnId}`;

    this.executeCommand(
      {
        id: `sort-${Date.now()}`,
        label,
        timestamp: Date.now(),
        execute: (s) => ({ ...s, sorts: nextSorts }),
        undo: (s) => ({ ...s, sorts: prevSorts }),
      },
      nextSorts.length === 0
        ? `Cleared sort on ${col?.header ?? columnId}`
        : `Sorted ${col?.header ?? columnId} ${nextSorts.find((s) => s.columnId === columnId)?.direction === 'asc' ? 'ascending' : 'descending'}`,
    );
  }

  public setSorts(sorts: readonly SortDescriptor[]): void {
    this.doc = { ...this.doc, sorts };
    this.commit('Updated sort configuration');
  }

  public setColumnFilter(filter: ColumnFilter | null, columnId: string): void {
    const prevFilters = this.doc.filters;
    const withoutCol = prevFilters.filter((f) => f.columnId !== columnId);
    const nextFilters =
      filter && filter.value !== '' && filter.value !== null && filter.value !== undefined
        ? [...withoutCol, filter]
        : withoutCol;

    const col = this.baseColumns.find((c) => c.id === columnId);
    this.executeCommand(
      {
        id: `filter-${Date.now()}`,
        label: `Filter ${col?.header ?? columnId}`,
        timestamp: Date.now(),
        execute: (s) => ({ ...s, filters: nextFilters }),
        undo: (s) => ({ ...s, filters: prevFilters }),
      },
      `Updated filter on ${col?.header ?? columnId}`,
    );
  }

  public setFilters(filters: readonly ColumnFilter[]): void {
    this.doc = { ...this.doc, filters };
    this.commit('Synchronized column filters');
  }

  public clearAllFilters(): void {
    const prevFilters = this.doc.filters;
    const prevQuery = this.doc.globalQuery;
    if (prevFilters.length === 0 && prevQuery === '') return;

    this.executeCommand(
      {
        id: `clear-filters-${Date.now()}`,
        label: 'Clear all filters',
        timestamp: Date.now(),
        execute: (s) => ({ ...s, filters: [], globalQuery: '' }),
        undo: (s) => ({ ...s, filters: prevFilters, globalQuery: prevQuery }),
      },
      'Cleared all filters',
    );
  }

  public setGlobalQuery(query: string): void {
    if (this.doc.globalQuery === query) return;
    this.doc = { ...this.doc, globalQuery: query };
    this.commit(`Filtered rows matching "${query}"`);
  }

  public resizeColumn(columnId: string, nextWidth: number, commitToHistory = true): void {
    const col = this.baseColumns.find((c) => c.id === columnId);
    const min = col?.minWidth ?? 72;
    const max = col?.maxWidth ?? 640;
    const clamped = Math.round(Math.max(min, Math.min(max, nextWidth)));
    const prevWidth = this.doc.columnWidths.get(columnId) ?? col?.width ?? 160;

    if (clamped === prevWidth) return;

    if (!commitToHistory) {
      const nextMap = new Map(this.doc.columnWidths);
      nextMap.set(columnId, clamped);
      this.doc = { ...this.doc, columnWidths: nextMap };
      this.commit();
      return;
    }

    this.executeCommand(
      {
        id: `resize-${Date.now()}`,
        label: `Resize ${col?.header ?? columnId} to ${clamped}px`,
        timestamp: Date.now(),
        execute: (s) => {
          const map = new Map(s.columnWidths);
          map.set(columnId, clamped);
          return { ...s, columnWidths: map };
        },
        undo: (s) => {
          const map = new Map(s.columnWidths);
          map.set(columnId, prevWidth);
          return { ...s, columnWidths: map };
        },
      },
      `Resized ${col?.header ?? columnId} column to ${clamped} pixels`,
    );
  }

  public setColumnVisibility(columnId: string, visible: boolean): void {
    const prevHidden = this.doc.hiddenColumns;
    const nextHidden = new Set(prevHidden);
    if (visible) {
      nextHidden.delete(columnId);
    } else {
      nextHidden.add(columnId);
    }
    const col = this.baseColumns.find((c) => c.id === columnId);
    this.executeCommand(
      {
        id: `vis-${Date.now()}`,
        label: `${visible ? 'Show' : 'Hide'} ${col?.header ?? columnId}`,
        timestamp: Date.now(),
        execute: (s) => ({ ...s, hiddenColumns: nextHidden }),
        undo: (s) => ({ ...s, hiddenColumns: prevHidden }),
      },
      `${visible ? 'Shown' : 'Hidden'} ${col?.header ?? columnId} column`,
    );
  }

  public setVisibleColumns(visibleIds: readonly string[]): void {
    const visibleSet = new Set(visibleIds);
    const nextHidden = new Set<string>();
    for (const col of this.baseColumns) {
      if (!visibleSet.has(col.id)) {
        nextHidden.add(col.id);
      }
    }
    this.doc = { ...this.doc, hiddenColumns: nextHidden };
    this.commit('Updated visible columns');
  }

  public setColumnPin(columnId: string, pin: PinPosition): void {
    const prevPins = this.doc.pinnedColumns;
    const nextPins = new Map(prevPins);
    nextPins.set(columnId, pin);
    const col = this.baseColumns.find((c) => c.id === columnId);

    this.executeCommand(
      {
        id: `pin-${Date.now()}`,
        label: pin ? `Pin ${col?.header ?? columnId} ${pin}` : `Unpin ${col?.header ?? columnId}`,
        timestamp: Date.now(),
        execute: (s) => ({ ...s, pinnedColumns: nextPins }),
        undo: (s) => ({ ...s, pinnedColumns: prevPins }),
      },
      pin ? `Pinned ${col?.header ?? columnId} to ${pin}` : `Unpinned ${col?.header ?? columnId}`,
    );
  }

  public setFocusedCell(coord: CellCoord): void {
    const rowCount = this.snapshotCache.processedRows.length;
    const colCount = this.snapshotCache.visibleColumns.length;
    if (rowCount === 0 || colCount === 0) return;

    const nextCoord: CellCoord = {
      rowIndex: Math.max(0, Math.min(rowCount - 1, coord.rowIndex)),
      colIndex: Math.max(0, Math.min(colCount - 1, coord.colIndex)),
    };

    if (
      nextCoord.rowIndex === this.focusedCell.rowIndex &&
      nextCoord.colIndex === this.focusedCell.colIndex
    ) {
      return;
    }

    this.focusedCell = nextCoord;
    this.commit();
  }

  public startEditing(rowIndex?: number, colIndex?: number): boolean {
    const rIdx = rowIndex ?? this.focusedCell.rowIndex;
    const cIdx = colIndex ?? this.focusedCell.colIndex;

    const row = this.snapshotCache.processedRows[rIdx];
    const colMetric = this.snapshotCache.visibleColumns[cIdx];
    if (!row || !colMetric || colMetric.column.editable === false) {
      return false;
    }

    const col = colMetric.column as ColumnDef<TData>;
    const rowId = this.getRowId(row);
    const initialValue = col.accessorFn ? col.accessorFn(row) : row[col.accessorKey];

    this.focusedCell = { rowIndex: rIdx, colIndex: cIdx };
    this.editingCell = {
      rowId,
      columnId: col.id,
      initialValue,
      draftValue: initialValue,
      error: null,
    };
    this.commit(`Editing ${col.header} on row ${rIdx + 1}`);
    return true;
  }

  public updateDraftValue(draftValue: unknown): void {
    if (!this.editingCell) return;
    const col = this.baseColumns.find((c) => c.id === this.editingCell?.columnId);
    const row = this.doc.rows.find((r) => this.getRowId(r) === this.editingCell?.rowId);
    const error = col?.validate && row ? col.validate(draftValue, row) : null;

    this.editingCell = {
      ...this.editingCell,
      draftValue,
      error,
    };
    this.commit();
  }

  public commitEdit(): boolean {
    if (!this.editingCell) return false;
    const { rowId, columnId, initialValue, draftValue } = this.editingCell;
    const col = this.baseColumns.find((c) => c.id === columnId);
    const row = this.doc.rows.find((r) => this.getRowId(r) === rowId);

    if (!col || !row) {
      this.editingCell = null;
      this.commit();
      return false;
    }

    const validationError = col.validate ? col.validate(draftValue, row) : null;
    if (validationError) {
      this.editingCell = { ...this.editingCell, error: validationError };
      this.commit(`Validation error: ${validationError}`);
      return false;
    }

    this.editingCell = null;

    if (Object.is(initialValue, draftValue)) {
      this.commit('Cancelled unchanged edit');
      return true;
    }

    const accessorKey = col.accessorKey;
    this.executeCommand(
      {
        id: `edit-${Date.now()}`,
        label: `Edit ${col.header} (${String(rowId)})`,
        timestamp: Date.now(),
        execute: (s) => ({
          ...s,
          rows: s.rows.map((r) =>
            this.getRowId(r) === rowId ? ({ ...r, [accessorKey]: draftValue } as TData) : r,
          ),
        }),
        undo: (s) => ({
          ...s,
          rows: s.rows.map((r) =>
            this.getRowId(r) === rowId ? ({ ...r, [accessorKey]: initialValue } as TData) : r,
          ),
        }),
      },
      `Updated ${col.header} to ${String(draftValue)}`,
    );
    return true;
  }

  public cancelEdit(): void {
    if (!this.editingCell) return;
    this.editingCell = null;
    this.commit('Cancelled cell edit');
  }

  public toggleRowSelection(rowId: RowId): void {
    if (this.selectedRowIds.has(rowId)) {
      this.selectedRowIds.delete(rowId);
    } else {
      this.selectedRowIds.add(rowId);
    }
    this.commit(`${this.selectedRowIds.size} rows selected`);
  }

  public toggleSelectAllFiltered(): void {
    const filtered = this.snapshotCache.processedRows;
    if (filtered.length === 0) return;

    const allSelected = filtered.every((row) => this.selectedRowIds.has(this.getRowId(row)));
    if (allSelected) {
      for (const row of filtered) {
        this.selectedRowIds.delete(this.getRowId(row));
      }
    } else {
      for (const row of filtered) {
        this.selectedRowIds.add(this.getRowId(row));
      }
    }
    this.commit(`${this.selectedRowIds.size} rows selected`);
  }

  public clearSelection(): void {
    if (this.selectedRowIds.size === 0) return;
    this.selectedRowIds.clear();
    this.commit('Cleared row selection');
  }

  public deleteSelectedRows(): number {
    if (this.selectedRowIds.size === 0) return 0;
    const idsToDelete = new Set(this.selectedRowIds);
    const prevRows = this.doc.rows;
    const nextRows = prevRows.filter((r) => !idsToDelete.has(this.getRowId(r)));
    const deletedCount = prevRows.length - nextRows.length;

    if (deletedCount === 0) return 0;

    this.selectedRowIds.clear();
    this.executeCommand(
      {
        id: `delete-rows-${Date.now()}`,
        label: `Delete ${deletedCount} row${deletedCount === 1 ? '' : 's'}`,
        timestamp: Date.now(),
        execute: (s) => ({ ...s, rows: nextRows }),
        undo: (s) => ({ ...s, rows: prevRows }),
      },
      `Deleted ${deletedCount} selected rows`,
    );
    return deletedCount;
  }

  public replaceRows(rows: readonly TData[]): void {
    this.history.clear();
    this.selectedRowIds.clear();
    this.editingCell = null;
    this.doc = { ...this.doc, rows };
    this.commit(`Loaded ${rows.length} rows`);
  }
}
