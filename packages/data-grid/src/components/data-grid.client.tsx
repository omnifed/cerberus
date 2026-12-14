'use client'

import { Show } from '@cerberus-design/react'
import {
  createEffect,
  createSignal,
  useSignal,
  useStore,
} from '@cerberus-design/signals'
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { HStack, Stack } from 'styled-system/jsx'
import { PARTS, SCOPE } from '../const'
import { DataGridProvider } from '../context.client'
import { createGridStore } from '../store'
import type { GridOptions, GridStore } from '../types'
import { Popover, PopoverAnchor } from '../ui/popover.client'
import { createPaginationOptions } from '../utils'
import { GridPagination } from './pagination.client'
import { GridViewport } from './viewport.client'

function DataGridEl<TData>(props: GridOptions<TData>) {
  const { data } = props

  const [ready, setReady] = useSignal<boolean>(false)
  const rootRef = useRef<HTMLDivElement>(null)
  // A signal (not a ref) so store computeds like rowCount re-run when the
  // pagination prop changes, while callbacks always read the latest props.
  const [[currentPagination, setCurrentPagination]] = useState(() =>
    createSignal(props.pagination),
  )

  useLayoutEffect(() => {
    setCurrentPagination(() => props.pagination)
  }, [props.pagination, setCurrentPagination])

  const store = useStore<GridStore<TData>>(() =>
    createGridStore({
      data,
      columns: props.columns,
      rowSize: props.rowSize,
      overlays: props.overlays,
      pagination: createPaginationOptions(props.pagination, currentPagination),
      pending: props.pending,
      theme: props.theme,
    }),
  )

  // Sync data in store with props

  useEffect(() => {
    store.updateData(data)
  }, [data, store])

  useEffect(() => {
    store.updateColumns(props.columns)
  }, [props.columns, store])

  useEffect(() => {
    store.updatePending(Boolean(props.pending))
  }, [props.pending, store])

  // Set root CSS vars with rootRef

  useEffect(() => {
    const el = rootRef.current
    if (!el) return

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        store.setContainerWidth(entry.contentRect.width)
      }
    })
    observer.observe(el)

    // Reactively apply CSS variables when they change in the store
    // This bypasses React entirely for performance
    const cleanupSignalEffect = createEffect(() => {
      Object.entries(store.rootCssVars()).forEach(([key, val]) => {
        el.style.setProperty(key, val)
      })
    })

    // Immediately mark as ready so the Viewport renders
    setReady(true)

    return () => {
      observer.disconnect()
      cleanupSignalEffect()
    }
  }, [store, setReady])

  return (
    <DataGridProvider createStore={() => store}>
      <Show when={props.toolbar}>
        {() => (
          <HStack data-scope={SCOPE} data-part={PARTS.TOOLBAR} w="full">
            {props.toolbar}
          </HStack>
        )}
      </Show>

      <Popover>
        <PopoverAnchor>
          <Stack
            data-scope={SCOPE}
            data-part={PARTS.ROOT}
            dir="columns"
            maxH="inherit"
            minH="inherit"
            gap="0"
            h="full"
            bgColor="page.surface.100/55"
            border="var(--border, 1px solid)"
            borderColor="var(--border-color, var(--cerberus-colors-page-border-initial))"
            rounded="var(--rounded, var(--cerberus-radii-lg))"
            overflow="hidden"
            w="full"
            ref={rootRef}
          >
            <Show when={ready}>
              {() => (
                <GridViewport overlays={props.overlays} rootRef={rootRef} />
              )}
            </Show>
            <GridPagination />
          </Stack>
        </PopoverAnchor>
      </Popover>

      <Show when={props.footer}>
        {() => (
          <HStack data-scope={SCOPE} data-part={PARTS.FOOTER} w="full">
            {props.footer}
          </HStack>
        )}
      </Show>
    </DataGridProvider>
  )
}

export const DataGrid = memo(DataGridEl) as typeof DataGridEl
