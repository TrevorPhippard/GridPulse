import { useEffect, useRef } from 'react';
import type { ColumnFilter, GridEngine, SortDescriptor, SortDirection } from '@gridcraft/core';

export interface UrlSyncConfig {
  paramPrefix?: string;
  debounceMs?: number;
}

function parseSortsFromSearch(params: URLSearchParams, prefix: string): SortDescriptor[] {
  const raw = params.get(`${prefix}sort`);
  if (!raw) return [];
  return raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((entry) => {
      const [columnId, dir] = entry.split(':');
      const direction: SortDirection = dir === 'desc' ? 'desc' : 'asc';
      return columnId ? { columnId, direction } : null;
    })
    .filter((item): item is SortDescriptor => item !== null);
}

function parseFiltersFromSearch(params: URLSearchParams, prefix: string): ColumnFilter[] {
  const raw = params.get(`${prefix}filters`);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ColumnFilter =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as ColumnFilter).columnId === 'string' &&
        typeof (item as ColumnFilter).operator === 'string' &&
        'value' in item,
    );
  } catch {
    return [];
  }
}

function parseVisibleColsFromSearch(params: URLSearchParams, prefix: string): string[] | null {
  const raw = params.get(`${prefix}cols`);
  if (!raw) return null;
  const list = raw
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  return list.length > 0 ? list : null;
}

export function useUrlGridSync<TData extends Record<string, unknown>>(
  engine: GridEngine<TData>,
  allColumnIds: readonly string[],
  config: UrlSyncConfig = {},
): void {
  const prefix = config.paramPrefix ?? 'gc_';
  const debounceMs = config.debounceMs ?? 120;
  const hydratedRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (hydratedRef.current || typeof window === 'undefined') return;
    hydratedRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const sorts = parseSortsFromSearch(params, prefix);
    const filters = parseFiltersFromSearch(params, prefix);
    const visibleCols = parseVisibleColsFromSearch(params, prefix);
    const q = params.get(`${prefix}q`);

    if (sorts.length > 0) {
      engine.setSorts(sorts);
    }
    if (filters.length > 0) {
      engine.setFilters(filters);
    }
    if (visibleCols) {
      const validIds = visibleCols.filter((id) => allColumnIds.includes(id));
      if (validIds.length > 0) {
        engine.setVisibleColumns(validIds);
      }
    }
    if (q !== null) {
      engine.setGlobalQuery(q);
    }
  }, [engine, allColumnIds, prefix]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const writeUrl = () => {
      const snap = engine.getSnapshot();
      const url = new URL(window.location.href);
      const params = url.searchParams;

      if (snap.sorts.length > 0) {
        params.set(
          `${prefix}sort`,
          snap.sorts.map((s) => `${s.columnId}:${s.direction}`).join(','),
        );
      } else {
        params.delete(`${prefix}sort`);
      }

      if (snap.filters.length > 0) {
        params.set(`${prefix}filters`, JSON.stringify(snap.filters));
      } else {
        params.delete(`${prefix}filters`);
      }

      if (snap.globalQuery.trim().length > 0) {
        params.set(`${prefix}q`, snap.globalQuery.trim());
      } else {
        params.delete(`${prefix}q`);
      }

      const visibleIds = snap.visibleColumns.map((m) => m.column.id);
      const isDefaultVisibility =
        visibleIds.length === allColumnIds.length &&
        allColumnIds.every((id) => visibleIds.includes(id));

      if (!isDefaultVisibility && visibleIds.length > 0) {
        params.set(`${prefix}cols`, visibleIds.join(','));
      } else {
        params.delete(`${prefix}cols`);
      }

      const nextUrl = `${url.pathname}${params.toString() ? `?${params.toString()}` : ''}${url.hash}`;
      window.history.replaceState(window.history.state, '', nextUrl);
    };

    const unsubscribe = engine.subscribe(() => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(writeUrl, debounceMs);
    });

    return () => {
      unsubscribe();
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [engine, allColumnIds, prefix, debounceMs]);
}
