import {
  CerberusDataGrid,
  createColumnHelper,
} from '@cerberus-design/data-grid'
import { configure, render, screen } from '@testing-library/react'
import { beforeAll, expect, test } from 'bun:test'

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
const columns = [
  helper.accessor('id', { header: 'ID', width: 120 }),
  helper.accessor('name', { header: 'Name', width: 160 }),
]
const data: Row[] = Array.from({ length: 25 }, (_, i) => ({
  id: i,
  name: `n${i}`,
}))

test('a plain-number count passed on rerender updates the page count', async () => {
  const { rerender } = render(
    <CerberusDataGrid
      data={data}
      columns={columns}
      pagination={{ pageSize: 25, count: 100 }}
    />,
  )
  expect(await screen.findByText(/1 of 4/i)).toBeTruthy()

  rerender(
    <CerberusDataGrid
      data={data}
      columns={columns}
      pagination={{ pageSize: 25, count: 50 }}
    />,
  )
  expect(await screen.findByText(/1 of 2/i)).toBeTruthy()
})
