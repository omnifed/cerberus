import {
  Accessor,
  batch,
  createComputed,
  createSignal,
} from '@cerberus-design/signals'
import type {
  ColumnDef,
  GridOptions,
  InternalColumn,
  PinnedState,
} from '../types'
import { determineRowHeight } from '../utils'

export type DataStore<TData> = {
  columns: Accessor<InternalColumn<TData>[]>
  orderedColumns: Accessor<InternalColumn<TData>[]>
  rows: Accessor<TData[]>
  rowSize: Accessor<number>
  allColsHidden: Accessor<boolean>
  totalHiddenCols: Accessor<number>
  hiddenColsMaxReached: Accessor<boolean>

  // Actions
  updateData: (data: TData[]) => void
  updateColumns: (columns: ColumnDef<TData>[]) => void
}

export function createDataStore<TData>(
  options: GridOptions<TData>,
): DataStore<TData> {
  const [rows, setRows] = createSignal<TData[]>(options.data)
  const [rowSize] = createSignal<number>(determineRowHeight(options.rowSize))
  const [columns, setColumns] = createSignal<InternalColumn<TData>[]>(
    options.columns.map((col) => createInternalColumn(col)),
  )
  let currentDefs = options.columns

  const totalHiddenCols = createComputed<number>(() => {
    return columns().filter((col) => !col.isVisible()).length
  })
  const hiddenColsMaxReached = createComputed<boolean>(() => {
    return totalHiddenCols() === columns().length - 1
  })
  const allColsHidden = createComputed<boolean>(() => {
    return columns().every((col) => !col.isVisible())
  })

  const orderedColumns = createComputed(() => {
    const left: InternalColumn<TData>[] = []
    const center: InternalColumn<TData>[] = []
    const right: InternalColumn<TData>[] = []

    columns().forEach((col) => {
      const pin = col.pinned()
      if (pin === 'left') left.push(col)
      else if (pin === 'right') right.push(col)
      else center.push(col)
    })

    return [...left, ...center, ...right]
  })

  return {
    columns,
    orderedColumns,
    rows,
    rowSize,
    allColsHidden,
    hiddenColsMaxReached,
    totalHiddenCols,

    updateData: (newData) => {
      setRows(newData)
    },

    updateColumns: (newDefs) => {
      if (newDefs === currentDefs) return
      currentDefs = newDefs

      const prevById = new Map(columns().map((col) => [col.id, col]))
      batch(() => {
        setColumns(
          newDefs.map((col) => createInternalColumn(col, prevById.get(col.id))),
        )
      })
    },
  }
}

// Private

/**
 * Builds the internal column for a definition. When `prev` has the same id,
 * its signals are reused, so a new `columns` prop keeps the user's pinning,
 * visibility and resizing. A feature that the new definition turns off goes
 * back to its default, since the user could no longer change it.
 */
function createInternalColumn<TData>(
  col: ColumnDef<TData>,
  prev?: InternalColumn<TData>,
): InternalColumn<TData> {
  const pinnable = Boolean(col.features?.pinning)
  const filterable = Boolean(col.features?.filter)
  const sortable = Boolean(col.features?.sort)
  const visibility = Boolean(col.features?.visibility)

  const hasFeatures = pinnable || filterable || sortable || visibility
  const minWForFeatures = 100

  let finalWidth = col.width ?? 150
  if (hasFeatures && col.width && col.width < minWForFeatures) {
    finalWidth = minWForFeatures
  }

  const isInitiallyHidden = col.features?.visibility?.defaultHidden ?? false
  const defaultPinned: PinnedState =
    col.features?.pinning?.defaultPosition ?? false

  const signals = prev
    ? reuseColumnSignals(prev, col, { pinnable, visibility, finalWidth })
    : createColumnSignals({
        isFlex: col.width === undefined,
        pinned: defaultPinned,
        isVisible: !isInitiallyHidden,
        width: finalWidth,
      })

  return {
    id: col.id,
    original: col,
    getValue: col.accessor,
    // feature flags
    pinnable,
    filterable,
    sortable,
    visibility,
    defaultVisibility: !isInitiallyHidden,
    ...signals,
  }
}

type ColumnSignals<TData> = Pick<
  InternalColumn<TData>,
  | 'isFlex'
  | 'pinned'
  | 'isVisible'
  | 'width'
  | 'setFlex'
  | 'setPinned'
  | 'setVisible'
  | 'setColWidth'
>

function createColumnSignals<TData>(init: {
  isFlex: boolean
  pinned: PinnedState
  isVisible: boolean
  width: number
}): ColumnSignals<TData> {
  const [isFlex, setFlex] = createSignal<boolean>(init.isFlex)
  const [pinned, setPinned] = createSignal<PinnedState>(init.pinned)
  const [isVisible, setVisible] = createSignal<boolean>(init.isVisible)
  const [width, setColWidth] = createSignal<number>(init.width)

  return {
    isFlex,
    pinned,
    isVisible,
    width,
    setFlex,
    setPinned,
    setVisible,
    setColWidth,
  }
}

function reuseColumnSignals<TData>(
  prev: InternalColumn<TData>,
  col: ColumnDef<TData>,
  next: { pinnable: boolean; visibility: boolean; finalWidth: number },
): ColumnSignals<TData> {
  if (!next.pinnable) prev.setPinned(false)
  if (!next.visibility) prev.setVisible(true)

  // A new `width` in the definition wins over the current width.
  if (col.width !== prev.original.width) {
    prev.setFlex(col.width === undefined)
    prev.setColWidth(next.finalWidth)
  }

  return {
    isFlex: prev.isFlex,
    pinned: prev.pinned,
    isVisible: prev.isVisible,
    width: prev.width,
    setFlex: prev.setFlex,
    setPinned: prev.setPinned,
    setVisible: prev.setVisible,
    setColWidth: prev.setColWidth,
  }
}
