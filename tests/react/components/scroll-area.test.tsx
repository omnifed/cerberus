import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { describeDXContract } from '@/test-utils/dx-harness'
import { ScrollArea } from '@cerberus-design/react/scroll-area'

describeDXContract({
  name: 'ScrollArea',
  Root: ScrollArea.Root,
  primitiveTestNode: (
    <ScrollArea.Viewport>
      <ScrollArea.Content data-testid="primitive-content">
        Content body
      </ScrollArea.Content>
    </ScrollArea.Viewport>
  ),
  abstractions: [
    {
      name: 'ScrollArea',
      Component: ScrollArea,
      defaultProps: {},
      children: 'Content body',
      PartToPatch: ScrollArea.Viewport,
      PartToReplace: ScrollArea.Corner,
    },
  ],
})

describe('ScrollArea abstraction', () => {
  afterEach(cleanup)

  test('renders the viewport, the content and a scrollbar on each axis', () => {
    const { container } = render(<ScrollArea>Content body</ScrollArea>)

    const viewport = container.querySelector('[data-part=viewport]')
    const content = container.querySelector('[data-part=content]')
    expect(viewport).toBeInTheDocument()
    expect(content).toHaveTextContent('Content body')
    expect(viewport?.contains(content ?? null)).toBe(true)

    const bars = container.querySelectorAll('[data-part=scrollbar]')
    expect(
      Array.from(bars).map((bar) => bar.getAttribute('data-orientation')),
    ).toEqual(['vertical', 'horizontal'])
    // One thumb per bar
    bars.forEach((bar) => {
      expect(bar.querySelector('[data-part=thumb]')).toBeInTheDocument()
    })
    expect(container.querySelector('[data-part=corner]')).toBeInTheDocument()
  })

  test('the scrollbars are overlays outside the viewport', () => {
    const { container } = render(<ScrollArea>Content body</ScrollArea>)
    const viewport = container.querySelector('[data-part=viewport]')

    container.querySelectorAll('[data-part=scrollbar]').forEach((bar) => {
      expect(viewport?.contains(bar)).toBe(false)
      expect((bar as HTMLElement).style.position).toBe('absolute')
    })
  })

  test('a Scrollbar patch applies to both axes and keeps each orientation', () => {
    render(
      <ScrollArea>
        <ScrollArea.Scrollbar data-testid="bar" />
        Content body
      </ScrollArea>,
    )
    const bars = screen.getAllByTestId('bar')
    expect(bars.map((bar) => bar.getAttribute('data-orientation'))).toEqual([
      'vertical',
      'horizontal',
    ])
  })

  test('a Content child with children replaces the default content', () => {
    render(
      <ScrollArea>
        <ScrollArea.Content data-testid="content">Replaced</ScrollArea.Content>
        Content body
      </ScrollArea>,
    )
    expect(screen.getByTestId('content')).toHaveTextContent('Replaced')
    expect(screen.queryByText('Content body')).not.toBeInTheDocument()
  })

  test('a ref on a Viewport patch reaches the element that scrolls', () => {
    const ref: { current: HTMLDivElement | null } = { current: null }
    render(
      <ScrollArea>
        <ScrollArea.Viewport ref={ref} />
        Content body
      </ScrollArea>,
    )
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current?.getAttribute('data-part')).toBe('viewport')
    expect(ref.current?.style.overflow).toBe('auto')
  })
})
