import { PageSizeChangeDetails, type PageDetails } from '@cerberus-design/react'
import {
  createComputed,
  createSignal,
  type Accessor,
  type Setter,
} from '@cerberus-design/signals'
import { DEFAULT_PAGE_IDX } from '../const'
import { GridOptions } from '../types'
import {
  determineDefaultPage,
  determineInitialCount,
  determinePageRange,
  determinePageSize,
} from '../utils'

export type PaginationStore = {
  defaultPage: number | undefined
  currentPageRange: Accessor<{ start: number; end: number }>
  pageIndex: Accessor<number>
  pageSize: Accessor<number>
  pageRange: Accessor<number[]>
  isServerPaginated: Accessor<boolean>
  // Actions
  setPage: (details: PageDetails) => void
  setPageIndex: Setter<number>
  setPageSize: (details: PageSizeChangeDetails) => void
}

export function createPaginationStore<TData>(
  options: GridOptions<TData>,
): PaginationStore {
  const initOptions = options.pagination

  const defaultPage = determineDefaultPage(initOptions)

  // Seed from defaultPage so the store matches what Ark renders on first paint
  const [pageIndex, setPageIndex] = createSignal<number>(
    defaultPage || DEFAULT_PAGE_IDX,
  )
  const [pageSize, setPageSize] = createSignal<number>(
    determinePageSize(initOptions),
  )
  const [pageRange] = createSignal<number[]>(determinePageRange(initOptions))

  // A count of 0 is still server-paginated (e.g. a server filter with no
  // matches), so the filter and sort delegates keep reaching the server.
  const isServerPaginated = createComputed<boolean>(
    () => determineInitialCount(options.pagination) !== undefined,
  )

  const currentPageRange = createComputed<{ start: number; end: number }>(
    () => {
      const idx = pageIndex()
      const size = pageSize()
      return {
        start: (idx - 1) * size,
        end: idx * size,
      }
    },
  )

  return {
    defaultPage,
    currentPageRange,
    pageIndex,
    pageSize,
    pageRange,
    isServerPaginated,

    setPage: (details) => {
      setPageIndex(details.page)
      const pagination = options.pagination
      if (typeof pagination === 'object') pagination.onPageChange?.(details)
    },

    setPageIndex,

    setPageSize: (details) => {
      if (isServerPaginated()) {
        // Reset to first page on size change to reset pagination
        setPageIndex(DEFAULT_PAGE_IDX)
      }
      setPageSize(details.pageSize)
      const pagination = options.pagination
      if (typeof pagination === 'object') pagination.onPageSizeChange?.(details)
    },
  }
}
