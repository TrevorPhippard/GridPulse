import { useEffect, useRef, useSyncExternalStore } from 'react';
import {
  GridEngine,
  type ColumnDef,
  type ColumnFilter,
  type GridEngineOptions,
  type GridSnapshot,
  type RowId,
  type SortDescriptor,
} from '@gridcraft/core';

export function useGridEngine<TData extends Record<string, unknown>>(
  options: GridEngineOptions<TData>,
): {
  engine: GridEngine<TData>;
  snapshot: GridSnapshot<TData>;
} {
  const engineRef = useRef<GridEngine<TData> | null>(null);

  if (!engineRef.current) {
    engineRef.current = new GridEngine<TData>(options);
  }

  const engine = engineRef.current;
  const snapshot = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);

  useEffect(() => {
    engine.replaceRows(options.rows);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, options.rows]);

  return { engine, snapshot };
}

export type { ColumnDef, ColumnFilter, GridSnapshot, RowId, SortDescriptor };
