import { afterEach, describe, expect, test } from 'bun:test'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { DataGrid, createColumnHelper } from '@cerberus-design/data-grid'
import { CerberusProvider } from '@cerberus-design/react'

type Row = { id: number; name: string }

const helper = createColumnHelper<Row>()
const columns = [
  helper.accessor('id', { header: 'ID' }),
  helper.accessor('name', { header: 'Name' }),
]
const rows: Row[] = Array.from({ length: 1000 }, (_, i) => ({
  id: i,
  name: `row-${i}`,
}))

function getViewport(container: HTMLElement) {
  const el = container.querySelector<HTMLElement>(
    '[data-scope=data-grid][data-part=viewport]',
  )
  if (!el) throw new Error('No Data Grid viewport')
  return el
}

describe('DataGrid viewport on ScrollArea', () => {
  afterEach(cleanup)

  test('the grid viewport is the ScrollArea viewport, the element that scrolls', () => {
    const { container } = render(
      <CerberusProvider>
        <DataGrid data={rows} columns={columns} />
      </CerberusProvider>,
    )
    const viewport = getViewport(container)

    // Ark marks the scroll element it owns and makes it scroll on both axes
    expect(viewport).toHaveAttribute('data-ownedby')
    expect(viewport.style.overflow).toBe('auto')

    // The header row and the rows render inside it
    expect(viewport).toContainElement(screen.getByText('ID'))
    expect(viewport).toContainElement(screen.getByText('row-0'))
  })

  test('the overlay scrollbars sit outside the viewport', () => {
    const { container } = render(
      <CerberusProvider>
        <DataGrid data={rows} columns={columns} />
      </CerberusProvider>,
    )
    const viewport = getViewport(container)
    const root = viewport.parentElement as HTMLElement
    const bars = root.querySelectorAll(':scope > [data-part=scrollbar]')

    expect(bars).toHaveLength(2)
    bars.forEach((bar) => {
      expect(viewport).not.toContainElement(bar as HTMLElement)
      expect((bar as HTMLElement).style.position).toBe('absolute')
    })
  })

  test('scrolling the viewport drives the virtualizer', async () => {
    const { container } = render(
      <CerberusProvider>
        <DataGrid data={rows} columns={columns} rowSize={40} />
      </CerberusProvider>,
    )
    const viewport = getViewport(container)
    expect(screen.getByText('row-0')).toBeInTheDocument()
    expect(screen.queryByText('row-600')).not.toBeInTheDocument()

    await act(async () => {
      // No layout here, so stand in for the browser's scroll position
      Object.defineProperty(viewport, 'scrollTop', {
        configurable: true,
        value: 600 * 40,
      })
      viewport.dispatchEvent(new Event('scroll'))
    })

    await waitFor(() => {
      expect(screen.queryByText('row-0')).not.toBeInTheDocument()
    })
    expect(screen.getByText('row-600')).toBeInTheDocument()
  })

  test('with rows, the content grows to the column width', () => {
    const { container } = render(
      <CerberusProvider>
        <DataGrid data={rows} columns={columns} />
      </CerberusProvider>,
    )
    const content = getViewport(container).querySelector<HTMLElement>(
      '[data-part=content]',
    )
    expect(content?.style.minWidth).toBe('fit-content')
  })

  test('with no rows the viewport and its scroll area are locked', () => {
    const { container } = render(
      <CerberusProvider>
        <DataGrid data={[]} columns={columns} />
      </CerberusProvider>,
    )
    const viewport = getViewport(container)
    expect(viewport).toHaveAttribute('data-lock', 'true')
    expect(viewport.parentElement).toHaveAttribute('data-lock', 'true')
    expect(viewport).toHaveAttribute('tabindex', '-1')
    // The overlay centers on the visible area, not the full column width
    const content = viewport.querySelector<HTMLElement>('[data-part=content]')
    expect(content?.style.minWidth).toBe('100%')
  })
})
