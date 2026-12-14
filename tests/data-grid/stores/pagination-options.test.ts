import {
  createColumnHelper,
  createGridStore,
  type GridOptions,
} from '@cerberus-design/data-grid'
import { createSignal } from '@cerberus-design/signals'
import { describe, expect, mock, test } from 'bun:test'
import { createPaginationOptions } from '../../node_modules/@cerberus-design/data-grid/src/utils'

type Row = { id: number }
const helper = createColumnHelper<Row>()
const columns = [
  helper.accessor('id', {
    header: 'ID',
    features: { sort: true, filter: true },
  }),
]
const data = [{ id: 2 }, { id: 1 }]

function setup(initial: GridOptions<Row>['pagination']) {
  let current = initial
  const store = createGridStore({
    data,
    columns,
    pagination: createPaginationOptions(initial, () => current),
  })
  return {
    store,
    update(next: GridOptions<Row>['pagination']) {
      current = next
    },
  }
}

function callbacks(query: string) {
  return {
    onPageChange: mock(() => query),
    onPageSizeChange: mock(() => query),
    onSortChange: mock(() => query),
  }
}

function fire(store: ReturnType<typeof setup>['store']) {
  store.setPage({ page: 3, pageSize: 25 })
  store.setPageSize({ pageSize: 50 })
  store.setSort('id', 'asc', true)
}

describe('DataGrid pagination options adapter', () => {
  test('refreshes only callbacks while retaining initialized settings and state', () => {
    const initial = callbacks('first')
    const { store, update } = setup({
      count: 100,
      defaultPage: 3,
      pageSize: 25,
      ...initial,
    })
    const storedColumns = store.columns()
    store.togglePinned('id', 'left')
    for (const query of ['second', 'third']) {
      const next = callbacks(query)
      update({
        count: 200,
        defaultPage: 8,
        pageSize: 100,
        customRange: [100],
        ...next,
      })
      expect(store.pageSize()).toBe(query === 'second' ? 25 : 50)
      expect(store.rowCount()).toBe(100)
      expect(store.pageRange()).toEqual([25, 50, 100])
      expect(store.defaultPage).toBe(3)
      expect(store.columns()).toBe(storedColumns)
      expect(store.columns()[0].pinned()).toBe('left')
      fire(store)
      for (const callback of Object.values(next)) {
        expect(callback).toHaveBeenCalledTimes(1)
        expect(callback.mock.results[0].value).toBe(query)
      }
      expect(next.onPageChange).toHaveBeenCalledWith({ page: 3, pageSize: 25 })
      expect(next.onPageSizeChange).toHaveBeenCalledWith({ pageSize: 50 })
      expect(next.onSortChange).toHaveBeenCalledWith('id', 'asc', true)
      expect(store.pageIndex()).toBe(1)
    }
    for (const callback of Object.values(initial))
      expect(callback).not.toHaveBeenCalled()
  })

  test.each([undefined, false, true, {}])(
    'adds and removes callbacks with %j',
    (absent) => {
      const { store, update } = setup({ count: 100 })
      const next = callbacks('current')
      update({ count: 100, ...next })
      fire(store)
      update(absent)
      fire(store)
      for (const callback of Object.values(next))
        expect(callback).toHaveBeenCalledTimes(1)
      expect(store.rowCount()).toBe(100)
      expect(store.isServerPaginated()).toBe(true)
    },
  )

  test('forwards the original count getter after callback props are replaced', () => {
    const [count, setCount] = createSignal(100)
    const { store, update } = setup({
      pageSize: 25,
      get count() {
        return count()
      },
    })
    expect([store.rowCount(), store.pageCount()]).toEqual([100, 4])
    update({ count: 200, ...callbacks('current') })
    setCount(50)
    expect([
      store.rowCount(),
      store.pageCount(),
      store.isServerPaginated(),
    ]).toEqual([50, 2, true])
    setCount(0)
    store.updateData([])
    expect([
      store.rowCount(),
      store.pageCount(),
      store.isServerPaginated(),
    ]).toEqual([0, 0, false])
    expect(store.visibleRows()).toEqual([])
  })

  const initialOptions: GridOptions<Row>['pagination'][] = [
    undefined,
    false,
    true,
    { pageSize: 50 },
    { pageSize: 50, customRange: [10, 20] },
  ]
  test.each(initialOptions)('preserves initial defaults for %j', (initial) => {
    const plain = createGridStore({ data, columns, pagination: initial })
    const { store, update } = setup(initial)
    expect([
      store.defaultPage,
      store.pageIndex(),
      store.pageSize(),
      store.pageRange(),
      store.rowCount(),
      store.visibleRows(),
    ]).toEqual([
      plain.defaultPage,
      plain.pageIndex(),
      plain.pageSize(),
      plain.pageRange(),
      plain.rowCount(),
      plain.visibleRows(),
    ])
    const next = callbacks('added')
    update({ count: 100, ...next })
    fire(store)
    expect(store.isServerPaginated()).toBe(false)
    expect(store.pageIndex()).toBe(3)
    expect(next.onSortChange).not.toHaveBeenCalled()
    expect(next.onPageChange).toHaveBeenCalledTimes(1)
    expect(next.onPageSizeChange).toHaveBeenCalledTimes(1)
  })

  test('keeps the original filter delegate and reset behavior', () => {
    const initial = mock()
    const next = mock()
    const { store, update } = setup({ count: 100, onFilterChange: initial })
    update({ count: 200, onFilterChange: next })
    store.setPageIndex(3)
    const filter = {
      active: ['id'],
      filters: { id: { id: 'id', operator: 'equals' as const, value: 1 } },
      editing: null,
    }
    store.setColFilter(filter)
    expect(initial).toHaveBeenCalledWith(filter)
    expect(initial).toHaveBeenCalledTimes(1)
    expect(next).not.toHaveBeenCalled()
    expect(store.pageIndex()).toBe(1)
  })
})
