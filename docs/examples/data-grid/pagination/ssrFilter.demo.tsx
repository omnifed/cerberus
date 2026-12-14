'use client'

import {
  DataGrid,
  type ColumnFilterState,
  type SortDirection,
} from '@cerberus-design/data-grid'
import { PageSizeChangeDetails, type PageDetails } from '@cerberus-design/react'
import { useQuery } from '@cerberus-design/signals'
import { useState, useTransition } from 'react'
import { Stack } from 'styled-system/jsx'
import { queryPaginatedEmployees, type PaginatedRequest } from '../api'
import { columns } from '../col-defs/employees'

export function SSRFilterDemo() {
  const [current, setCurrent] = useState<PaginatedRequest>({
    page: 1,
    pageSize: 25,
    sortBy: null,
    sortDirection: null,
    filters: {},
  })
  const [pending, startTransition] = useTransition()
  const data = useQuery(queryPaginatedEmployees(current))

  function handlePageChange(details: PageDetails) {
    startTransition(() => {
      setCurrent({ ...current, ...details })
    })
  }

  function handlePageSizeChange(details: PageSizeChangeDetails) {
    startTransition(() => {
      setCurrent({ ...current, page: 1, pageSize: details.pageSize })
    })
  }

  function handleSortChange(colId: string, direction: SortDirection) {
    startTransition(() => {
      setCurrent({
        ...current,
        page: 1,
        sortBy: direction ? colId : null,
        sortDirection: direction,
      })
    })
  }

  function handleFilterChange(state: ColumnFilterState) {
    // Send only the active filters, and start over from the first page.
    // The server returns the filtered `count`, which updates the page count.
    const filters = Object.fromEntries(
      state.active.map((id) => [id, state.filters[id]]),
    )
    startTransition(() => {
      setCurrent({ ...current, page: 1, filters })
    })
  }

  return (
    <Stack direction="column" h="20rem" w="3/4">
      <DataGrid
        columns={columns}
        data={data.data}
        overlays={{
          initial: 'skeleton',
          pending: 'linear',
        }}
        pagination={{
          count: data.pagination.count,
          onPageChange: handlePageChange,
          onPageSizeChange: handlePageSizeChange,
          onSortChange: handleSortChange,
          onFilterChange: handleFilterChange,
        }}
        pending={pending}
      />
    </Stack>
  )
}
