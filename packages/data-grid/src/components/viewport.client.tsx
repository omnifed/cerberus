'use client'

import { For, ScrollArea, Show } from '@cerberus-design/react'
import { createComputed, useRead } from '@cerberus-design/signals'
import { memo, useMemo, useRef, type RefObject } from 'react'
import { Box, HStack, Stack } from 'styled-system/jsx'
import { PARTS, SCOPE } from '../const'
import { useDataGridContext } from '../context.client'
import { NoColumnsLayout } from '../layouts/no-columns.client'
import type { InternalColumn, OverlaySlots } from '../types'
import { PopoverContent } from '../ui/popover.client'
import { useVirtualizer } from '../virtualizer.client'
import { GridHeaderCell, GridRow } from './grid.client'
import { NoContentOverlay, PendingOverlay } from './overlays'

interface GridViewportProps {
  rootRef: RefObject<HTMLDivElement | null>
  overlays?: OverlaySlots
}

export const GridViewport = memo(function GridViewport(
  props: GridViewportProps,
) {
  const { rootRef, overlays } = props

  const viewportRef = useRef<HTMLDivElement>(null)

  const store = useDataGridContext()

  const columns = useRead(store.columns)
  const rowCount = useRead(store.rowCount)
  const staticRows = useRead(store.rows)
  const allColsHidden = useRead(store.allColsHidden)

  const pending = useRead(store.pending)
  const pendingVariant = useRead(store.pendingVariant)

  const shouldLock = createComputed(() => rowCount <= 0)

  const hasNonSkeleton = useMemo<boolean>(() => {
    if (!overlays) return false
    return overlays?.pending !== 'skeleton'
  }, [overlays])

  if (allColsHidden) {
    return <NoColumnsLayout />
  }

  const locked = (pending && hasNonSkeleton) || shouldLock()

  // The overlay scrollbars take no layout space and only show on the axis
  // that overflows. The ScrollArea viewport is the element that scrolls, so
  // the virtualizer reads it through `viewportRef`.
  return (
    <ScrollArea
      data-lock={locked}
      h="full"
      minH="0"
      minW="full"
      w="full"
      css={{
        // Locked: no scrolling, so the bars stay hidden and inert
        '&:is([data-lock=true]) > [data-scope=scroll-area][data-part=scrollbar]':
          {
            display: 'none!',
          },
        // Start the vertical bar below the sticky header so it never covers
        // the header cells' menu triggers
        '& > [data-scope=scroll-area][data-part=scrollbar][data-orientation=vertical]':
          {
            top: 'var(--row-height)!',
          },
      }}
    >
      <ScrollArea.Viewport
        data-scope={SCOPE}
        data-part={PARTS.VIEWPORT}
        data-lock={locked}
        // Locked: not a tab stop, since it can't scroll
        {...(locked && { tabIndex: -1 })}
        pos="relative"
        css={{
          '&:is([data-lock=true])': {
            overflow: 'hidden!',
          },
        }}
        ref={viewportRef}
      />
      {/* Locked: match the viewport, not the column width, so the overlays
          fill and center on the visible area. Ark sets minWidth: fit-content */}
      <ScrollArea.Content
        h={locked ? 'full' : undefined}
        style={locked ? { minWidth: '100%' } : undefined}
      />

      <Box
        role="grid"
        aria-rowcount={staticRows.length + 1}
        aria-colcount={columns.length}
        h="var(--row-height)"
        pos="sticky"
        top="0"
        w="var(--total-grid-width)"
        zIndex="sticky"
      >
        <HStack
          aria-rowindex={1}
          role="rowgroup"
          gap="0"
          h="full"
          pos="relative"
          w="full"
        >
          <For each={columns}>
            {(col) => <VisibleHeaderCell column={col} key={col.id} />}
          </For>
        </HStack>
      </Box>

      <Show
        when={rowCount > 0}
        fallback={<NoContentOverlay custom={overlays?.noContent} />}
      >
        {() => <TableRows viewportRef={viewportRef} />}
      </Show>

      <Show when={pending}>
        {() => <PendingOverlay variant={pendingVariant} />}
      </Show>

      <PopoverContent ref={rootRef} />
    </ScrollArea>
  )
})

function VisibleHeaderCell(props: { column: InternalColumn<unknown> }) {
  const isVisible = useRead(props.column.isVisible)
  return (
    <Show when={isVisible}>
      {() => <GridHeaderCell column={props.column} />}
    </Show>
  )
}

// Rows to display

interface TableRowsProps {
  viewportRef: RefObject<HTMLDivElement | null>
}

const TableRows = memo((props: TableRowsProps) => {
  const store = useDataGridContext()
  const { virtualRows, totalHeight } = useVirtualizer(store, props.viewportRef)

  const isServerPaginated = useRead(store.isServerPaginated)
  const staticRows = useRead(store.visibleRows)

  return (
    <Show
      when={isServerPaginated}
      fallback={
        <Box
          pos="relative"
          w="var(--total-grid-width)"
          style={{
            height: `${totalHeight}px`,
          }}
        >
          <For each={virtualRows}>
            {(vRow) => (
              <GridRow
                key={vRow.index}
                row={vRow.data}
                index={vRow.index}
                offsetY={vRow.offsetY}
              />
            )}
          </For>
        </Box>
      }
    >
      {() => (
        <Stack direction="column" gap="0" w="var(--total-grid-width)">
          <For each={staticRows}>
            {(row, index) => <GridRow key={index} row={row} index={index} />}
          </For>
        </Stack>
      )}
    </Show>
  )
})
