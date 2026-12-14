import { createComputed } from '@cerberus-design/signals'
import {
  createDataStore,
  createFilterStore,
  createLayoutStore,
  createPaginationStore,
  createSortStore,
  createSSRStore,
  createVisibilityStore,
} from './stores'
import type { FeatureOpenOption, GridOptions, GridStore } from './types'
import { determineInitialCount } from './utils'

/**
 * Internal signal-based Store engine driving the state. We expose this in
 * the public Context API.
 *
 * ## IMPORTANT
 * Only use this when you want a unique instance of the GridStore that is used
 * for a hand-rolled DataGrid component. **This will not sync to the DataGrid
 * component provided by this library.**
 */
export function createGridStore<TData>(
  options: GridOptions<TData>,
): GridStore<TData> {
  // 1. Core Data
  const dataStore = createDataStore(options)

  // 2. Feature Stores
  const paginationStore = createPaginationStore(options)
  const ssrStore = createSSRStore(options, paginationStore)
  const filterStore = createFilterStore(dataStore, ssrStore)
  const sortStore = createSortStore({
    columns: dataStore.columns,
    filteredRows: filterStore.filteredRows,
    ssrStore,
  })
  const visibilityStore = createVisibilityStore()

  // 3. Layout
  const layoutStore = createLayoutStore({
    ...options,
    orderedColumns: dataStore.orderedColumns,
    columns: dataStore.columns,
    rowSize: dataStore.rowSize,
  })

  // Derived pagination for SSR - Cerby handles client-side pagination
  const initialPagination = options.pagination
  const rowCount = createComputed(() => {
    return (
      determineInitialCount(initialPagination) ??
      filterStore.filteredRows().length
    )
  })
  const pageCount = createComputed(() =>
    Math.ceil(rowCount() / paginationStore.pageSize()),
  )

  const visibleRows = createComputed(() => {
    const size = paginationStore.pageSize()
    const rows = sortStore.sortedRows()

    if (paginationStore.isServerPaginated()) return rows

    if (size) {
      const ctx = paginationStore.currentPageRange()
      return rows.slice(ctx.start, ctx.end)
    }

    return rows
  })

  const featureOpen = createComputed<FeatureOpenOption>(() => {
    if (filterStore.colFilters().editing) return { open: true, key: 'filter' }
    if (visibilityStore.showManage()) return { open: true, key: 'manage' }
    return { open: false, key: null }
  })

  return {
    ...dataStore,
    ...paginationStore,
    ...filterStore,
    ...sortStore,
    ...visibilityStore,
    ...layoutStore,
    rowCount,
    pageCount,
    visibleRows,
    featureOpen,
  }
}
