'use client'

import { DataGrid } from '@cerberus-design/data-grid'
import { PageSizeChangeDetails, type PageDetails } from '@cerberus-design/react'
import { useQuery } from '@cerberus-design/signals'
import { useState, useTransition } from 'react'
import { Stack } from 'styled-system/jsx'
import { queryPaginatedEmployees, type PaginatedRequest } from '../api'
import { columns, withoutFeatures } from '../col-defs/employees'

// This demo only sends paging to the server, so sorting and filtering are off
const serverColumns = withoutFeatures(columns, ['sort', 'filter'])

// Use native React state and transitions for server requests. The transition
// keeps the current page on screen, with the `pending` overlay, while the next
// request loads, instead of suspending the whole grid.
function useDeferredValue() {
  const [current, setCurrent] = useState<PaginatedRequest>({
    page: 1,
    pageSize: 25,
  })
  const [pending, startTransition] = useTransition()
  return {
    current,
    setCurrent,
    pending,
    startTransition,
  }
}

export function CountDemo() {
  const { current, setCurrent, pending, startTransition } = useDeferredValue()
  const data = useQuery(queryPaginatedEmployees(current))

  function handlePageChange(details: PageDetails) {
    startTransition(() => {
      setCurrent({ ...current, ...details })
    })
  }

  function handlePageSizeChange(details: PageSizeChangeDetails) {
    // The grid returns to the first page when the page size changes
    startTransition(() => {
      setCurrent({ ...current, page: 1, pageSize: details.pageSize })
    })
  }

  return (
    <Stack direction="column" h="20rem" w="3/4">
      <DataGrid
        columns={serverColumns}
        data={data.data}
        overlays={{
          initial: 'skeleton',
          pending: 'linear',
        }}
        pagination={{
          count: data.pagination.count,
          onPageChange: handlePageChange,
          onPageSizeChange: handlePageSizeChange,
        }}
        pending={pending}
      />
    </Stack>
  )
}
