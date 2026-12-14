import {
  createColumnHelper,
  createGridStore,
  type GridOptions,
} from '@cerberus-design/data-grid'
import { createSignal } from '@cerberus-design/signals'
import { describe, expect, mock, test } from 'bun:test'

type Row = { id: number }
const helper = createColumnHelper<Row>()
const columns = [
  helper.accessor('id', { header: 'ID', features: { sort: true } }),
]
const data = [{ id: 2 }, { id: 1 }]

function setup(initial: GridOptions<Row>['pagination']) {
  let pagination = initial
  const store = createGridStore({
    data,
    columns,
    get pagination() {
      return pagination
    },
  })
  return {
    store,
    update: (next: GridOptions<Row>['pagination']) => {
      pagination = next
    },
  }
}

function callbacks(page: number) {
  return {
    onPageChange: mock(() => page),
    onPageSizeChange: mock(() => page),
    onSortChange: mock(() => page),
  }
}

const events = [
  [
    'onPageChange',
    (store: ReturnType<typeof setup>['store']) =>
      store.setPage({ page: 3, pageSize: 25 }),
    [{ page: 3, pageSize: 25 }],
  ],
  [
    'onPageSizeChange',
    (store: ReturnType<typeof setup>['store']) =>
      store.setPageSize({ pageSize: 50 }),
    [{ pageSize: 50 }],
  ],
  [
    'onSortChange',
    (store: ReturnType<typeof setup>['store']) =>
      store.setSort('id', 'asc', true),
    ['id', 'asc', true],
  ],
] as const

describe('pagination callbacks', () => {
  test.each(events)(
    '%s uses the current query closure and event arguments',
    (name, fire, args) => {
      const first = callbacks(1)
      const next = callbacks(2)
      const { store, update } = setup({ count: 100, ...first })
      store.setPageIndex(2)
      update({ count: 100, ...next })

      fire(store)

      expect(first[name]).not.toHaveBeenCalled()
      expect(next[name]).toHaveBeenCalledTimes(1)
      expect(next[name]).toHaveBeenCalledWith(...args)
      expect(next[name].mock.results[0].value).toBe(2)
    },
  )

  test.each(events)(
    '%s can be added and removed without recreating the store',
    (name, fire) => {
      const { store, update } = setup({ count: 100 })
      const next = callbacks(2)
      update({ count: 100, ...next })
      fire(store)
      expect(next[name]).toHaveBeenCalledTimes(1)

      update({ count: 100 })
      fire(store)
      expect(next[name]).toHaveBeenCalledTimes(1)
    },
  )

  test.each([undefined, false, true])(
    'removing the pagination object with %s removes its callbacks',
    (pagination) => {
      const first = callbacks(1)
      const { store, update } = setup({ count: 100, ...first })
      update(pagination)
      for (const [, fire] of events) fire(store)
      for (const spy of Object.values(first)) expect(spy).not.toHaveBeenCalled()
    },
  )

  test('refreshing handlers preserves initialized state and server reset behavior', () => {
    const first = callbacks(1)
    const next = callbacks(2)
    const { store, update } = setup({
      count: 100,
      defaultPage: 3,
      pageSize: 25,
      ...first,
    })
    const storedColumns = store.columns()
    store.togglePinned('id', 'left')
    update({
      count: 200,
      defaultPage: 8,
      pageSize: 50,
      customRange: [50],
      ...next,
    })

    expect(store.pageIndex()).toBe(3)
    expect(store.pageSize()).toBe(25)
    expect(store.rowCount()).toBe(200)
    expect(store.columns()).toBe(storedColumns)
    expect(store.columns()[0].pinned()).toBe('left')

    store.toggleSort('id', true)
    expect(store.pageIndex()).toBe(1)
    expect(next.onSortChange).toHaveBeenCalledWith('id', 'desc', true)
    expect(next.onSortChange).toHaveBeenCalledTimes(1)
    expect(next.onPageChange).not.toHaveBeenCalled()

    store.setPageIndex(3)
    store.setPageSize({ pageSize: 50 })
    expect(store.pageIndex()).toBe(1)
    expect(next.onPageSizeChange).toHaveBeenCalledTimes(1)
    expect(next.onPageChange).not.toHaveBeenCalled()
  })

  test('keeps the nested count getter reactive', () => {
    const [count, setCount] = createSignal(100)
    const { store } = setup({
      pageSize: 25,
      get count() {
        return count()
      },
    })
    expect(store.rowCount()).toBe(100)
    expect(store.pageCount()).toBe(4)
    expect(store.isServerPaginated()).toBe(true)

    setCount(50)
    expect(store.rowCount()).toBe(50)
    expect(store.pageCount()).toBe(2)

    setCount(0)
    store.updateData([])
    expect(store.rowCount()).toBe(0)
    expect(store.pageCount()).toBe(0)
    expect(store.visibleRows()).toEqual([])
  })

  test('tracks replacement pagination objects through a public accessor', () => {
    const [pagination, setPagination] = createSignal<
      GridOptions<Row>['pagination']
    >({ count: 100, pageSize: 25 })
    const store = createGridStore({
      data,
      columns,
      get pagination() {
        return pagination()
      },
    })
    expect([store.rowCount(), store.pageCount()]).toEqual([100, 4])
    setPagination({ count: 50, pageSize: 25 })
    expect([
      store.rowCount(),
      store.pageCount(),
      store.isServerPaginated(),
    ]).toEqual([50, 2, true])
  })

  test('tracks the outer pagination getter before the first derived read', () => {
    const [count, setCount] = createSignal(100)
    const store = createGridStore({
      data,
      columns,
      get pagination() {
        return { count: count(), pageSize: 25 }
      },
    })
    setCount(50)
    expect([
      store.rowCount(),
      store.pageCount(),
      store.isServerPaginated(),
    ]).toEqual([50, 2, true])
  })

  test('client-side sorting stays local after handlers change', () => {
    const { store, update } = setup({ pageSize: 25 })
    const next = callbacks(2)
    update({ pageSize: 25, ...next })
    store.setPageIndex(3)
    store.setSort('id', 'asc')
    expect(store.pageIndex()).toBe(3)
    store.setPageIndex(1)
    expect(store.visibleRows()).toEqual([{ id: 1 }, { id: 2 }])
    expect(next.onSortChange).not.toHaveBeenCalled()

    store.setPage({ page: 2, pageSize: 25 })
    store.setPageSize({ pageSize: 50 })
    expect(store.pageIndex()).toBe(2)
    expect(next.onPageChange).toHaveBeenCalledTimes(1)
    expect(next.onPageSizeChange).toHaveBeenCalledTimes(1)
  })
})
