import {
  CerberusDataGrid,
  createColumnHelper,
  createGridStore,
} from '@cerberus-design/data-grid'
import { configure, render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, test } from 'bun:test'

type Row = { id: number; name: string }

configure({
  getElementError: (message: string | null) => new Error(String(message)), // no DOM dump
})

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
})

const helper = createColumnHelper<Row>()
const data: Row[] = [
  { id: 1, name: 'Ada' },
  { id: 2, name: 'Grace' },
]

const idCol = helper.accessor('id', {
  header: 'ID',
  width: 120,
  features: { pinning: true, visibility: true },
})
const nameCol = helper.accessor('name', { header: 'Name', width: 160 })

describe('createGridStore updateColumns', () => {
  test('adds, removes and reorders columns from the new definitions', () => {
    const store = createGridStore({ data, columns: [idCol, nameCol] })
    const select = helper.display({
      id: 'select',
      header: 'Select',
      cell: () => null,
    })

    store.updateColumns([select, nameCol])

    expect(store.columns().map((c) => c.id)).toEqual(['select', 'name'])
  })

  test('keeps pinning, visibility and resized width for kept columns', () => {
    const store = createGridStore({ data, columns: [idCol, nameCol] })
    const before = store.columns()[0]
    before.setPinned('left')
    before.setVisible(false)
    before.setColWidth(300)

    store.updateColumns([{ ...idCol, header: 'Identifier' }, nameCol])

    const after = store.columns()[0]
    expect(after).not.toBe(before)
    expect(after.original.header).toBe('Identifier')
    expect(after.pinned()).toBe('left')
    expect(after.isVisible()).toBe(false)
    expect(after.width()).toBe(300)
  })

  test('resets state a removed feature can no longer change', () => {
    const store = createGridStore({ data, columns: [idCol, nameCol] })
    const before = store.columns()[0]
    before.setPinned('left')
    before.setVisible(false)

    store.updateColumns([{ ...idCol, features: undefined }, nameCol])

    const after = store.columns()[0]
    expect(after.pinnable).toBe(false)
    expect(after.pinned()).toBe(false)
    expect(after.isVisible()).toBe(true)
  })

  test('applies a new width from the definition', () => {
    const store = createGridStore({ data, columns: [idCol, nameCol] })

    store.updateColumns([idCol, { ...nameCol, width: 240 }])
    expect(store.columns()[1].width()).toBe(240)
    expect(store.columns()[1].isFlex()).toBe(false)

    store.updateColumns([idCol, { ...nameCol, width: undefined }])
    expect(store.columns()[1].isFlex()).toBe(true)
  })

  test('ignores the same columns array', () => {
    const columns = [idCol, nameCol]
    const store = createGridStore({ data, columns })
    const before = store.columns()

    store.updateColumns(columns)

    expect(store.columns()).toBe(before)
  })
})

describe('DataGrid columns prop', () => {
  test('shows a column added on rerender', async () => {
    const { rerender } = render(
      <CerberusDataGrid data={data} columns={[idCol, nameCol]} />,
    )
    expect(await screen.findByText('Name')).toBeTruthy()
    expect(screen.queryByText('Select')).toBeNull()

    const select = helper.display({
      id: 'select',
      header: 'Select',
      cell: ({ row }) => <span>pick {row.name}</span>,
    })
    rerender(
      <CerberusDataGrid data={data} columns={[select, idCol, nameCol]} />,
    )

    expect(await screen.findByText('Select')).toBeTruthy()
    expect(await screen.findByText('pick Ada')).toBeTruthy()
  })

  test('renders a cell that reads new state on rerender', async () => {
    function makeColumns(checked: boolean) {
      return [
        idCol,
        helper.display({
          id: 'checked',
          header: 'Checked',
          cell: ({ row }) => (
            <span>
              {row.name}: {checked ? 'on' : 'off'}
            </span>
          ),
        }),
      ]
    }

    const { rerender } = render(
      <CerberusDataGrid data={data} columns={makeColumns(false)} />,
    )
    expect(await screen.findByText('Ada: off')).toBeTruthy()

    rerender(<CerberusDataGrid data={data} columns={makeColumns(true)} />)

    expect(await screen.findByText('Ada: on')).toBeTruthy()
    expect(screen.queryByText('Ada: off')).toBeNull()
  })
})
