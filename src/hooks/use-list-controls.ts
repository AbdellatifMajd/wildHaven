"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { normalizeSearch } from "@/utils/text";

export type SortDirection = "asc" | "desc";
export type SortState<K extends string> = { key: K; direction: SortDirection };

export type ListConfig<T, F extends Record<string, string>, S extends string> = {
  /** Texts searched by the search box (accent- and case-insensitive). */
  searchText: (item: T) => readonly (string | null | undefined)[];
  /** Filter values; the "all" value disables a filter. */
  initialFilters: F;
  matchesFilters: (item: T, filters: F) => boolean;
  /** Ascending comparators; the direction is applied by the hook. */
  sorters: Record<S, (a: T, b: T) => number>;
  initialSort: SortState<S>;
  initialPageSize: number;
};

export const ALL = "all";

/** Page sizes: card grids and tables. */
export const CARD_PAGE_SIZES = [12, 24, 48] as const;
export const TABLE_PAGE_SIZES = [10, 20, 50] as const;

/**
 * Client-side search, filtering, sorting and pagination for endpoints that
 * return complete collections. Define `config` at module level so its
 * functions keep a stable identity.
 */
export function useListControls<T, F extends Record<string, string>, S extends string>(
  items: readonly T[] | undefined,
  config: ListConfig<T, F, S>,
) {
  const [query, setQueryState] = useState("");
  const [filters, setFilters] = useState<F>(config.initialFilters);
  const [sort, setSortState] = useState<SortState<S>>(config.initialSort);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(config.initialPageSize);
  const deferredQuery = useDeferredValue(query);

  const { searchText, matchesFilters, sorters } = config;

  const filtered = useMemo(() => {
    const needle = normalizeSearch(deferredQuery);
    return (items ?? []).filter(
      (item) =>
        matchesFilters(item, filters) &&
        (needle === "" ||
          searchText(item).some((text) => text && normalizeSearch(text).includes(needle))),
    );
  }, [items, deferredQuery, filters, matchesFilters, searchText]);

  const sorted = useMemo(() => {
    const compare = sorters[sort.key];
    const factor = sort.direction === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => compare(a, b) * factor);
  }, [filtered, sort, sorters]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  // Clamp when the list shrinks (e.g. after a deletion on the last page).
  const currentPage = Math.min(page, pageCount);
  const pageItems = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const isFiltered =
    query.trim() !== "" ||
    (Object.keys(filters) as (keyof F)[]).some((key) => filters[key] !== config.initialFilters[key]);

  return {
    query,
    setQuery: (value: string) => {
      setQueryState(value);
      setPage(1);
    },
    filters,
    setFilter: <K extends keyof F>(key: K, value: F[K]) => {
      setFilters((current) => ({ ...current, [key]: value }));
      setPage(1);
    },
    resetFilters: () => {
      setQueryState("");
      setFilters(config.initialFilters);
      setPage(1);
    },
    sort,
    setSort: (next: SortState<S>) => {
      setSortState(next);
      setPage(1);
    },
    /** Table headers: first click ascending, second click descending. */
    toggleSort: (key: S) => {
      setSortState((current) =>
        current.key === key
          ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
          : { key, direction: "asc" },
      );
      setPage(1);
    },
    page: currentPage,
    setPage,
    pageSize,
    setPageSize: (size: number) => {
      setPageSizeState(size);
      setPage(1);
    },
    pageCount,
    pageItems,
    totalCount: items?.length ?? 0,
    filteredCount: sorted.length,
    isFiltered,
  };
}

/** Named sort choice for card grids (a select instead of sortable headers). */
export type SortOption<S extends string, Id extends string = string> = { id: Id; sort: SortState<S> };

export const findSortOption = <S extends string, Id extends string>(
  options: readonly SortOption<S, Id>[],
  sort: SortState<S>,
) =>
  options.find((option) => option.sort.key === sort.key && option.sort.direction === sort.direction) ??
  options[0];

/** Comparators shared by several lists. */
export const compareText = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: "base" });
export const compareDate = (a: string | null, b: string | null) =>
  (a ? Date.parse(a) : 0) - (b ? Date.parse(b) : 0);
