import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { CerberusProvider } from '@cerberus-design/react'
import { Accordion } from '@cerberus-design/react/accordion'
import { slotRecipes } from '@cerberus/panda-preset'
import { ChevronDown } from '@carbon/icons-react'
import { makeConfig } from '@/utils'

const { accordion } = slotRecipes

// v1's top-level `AccordionItemGroup` is now the `Accordion.ItemGroup` abstraction
describe('Accordion.ItemGroup', () => {
  const config = makeConfig()
  afterEach(cleanup)

  test('should render an accordion element', () => {
    render(
      <CerberusProvider config={config}>
        <Accordion defaultValue={['one']}>
          <Accordion.ItemGroup heading="Accordion Item 1" value="one">
            Accordion content
          </Accordion.ItemGroup>
        </Accordion>
      </CerberusProvider>,
    )
    const trigger = screen.getByRole('button', { name: /Accordion Item 1/i })
    expect(trigger).toHaveAttribute('data-part', 'item-trigger')
    expect(trigger).toHaveAttribute('data-indicator-position', 'end')
    expect(screen.getByText(/Accordion content/i)).toHaveAttribute(
      'data-part',
      'item-content',
    )
  })

  test('should render the indicator before the heading when indicatorPosition is start', () => {
    render(
      <CerberusProvider config={config}>
        <Accordion>
          <Accordion.ItemGroup
            heading="Accordion Item 1"
            value="one"
            indicatorPosition="start"
          >
            Accordion content
          </Accordion.ItemGroup>
        </Accordion>
      </CerberusProvider>,
    )
    const trigger = screen.getByRole('button', { name: /Accordion Item 1/i })
    expect(trigger).toHaveAttribute('data-indicator-position', 'start')
    expect(trigger.firstElementChild).toHaveAttribute(
      'data-part',
      'item-indicator',
    )
  })
})

// #2915: the default indicator is the `<svg>` itself (`asChild`), so the size
// rules must match it as well as an `<svg>` inside an `Accordion.ItemIndicator`
describe('Accordion.ItemGroup indicator size', () => {
  const config = makeConfig()
  afterEach(cleanup)

  // happy-dom mis-evaluates a complex selector inside `:is()`, so match each
  // selector of `& :is(a, b)` on its own, as `:scope a` and `:scope b`
  function scopedSelectors(key: string): string[] {
    const inner = key.match(/^& :is\((.*)\)$/)?.[1] ?? key.slice(2)
    const list: string[] = []
    let depth = 0
    let current = ''
    for (const char of inner) {
      if (char === '(') depth++
      if (char === ')') depth--
      if (char === ',' && depth === 0) {
        list.push(current)
        current = ''
      } else current += char
    }
    list.push(current)
    return list.map((selector) => `:scope ${selector.trim()}`)
  }

  function sizeRulesFor(size: 'sm' | 'lg', indicatorChild: boolean) {
    const { container } = render(
      <CerberusProvider config={config}>
        <Accordion size={size}>
          <Accordion.ItemGroup value="a" heading="H">
            {indicatorChild && (
              <Accordion.ItemIndicator>
                <ChevronDown />
              </Accordion.ItemIndicator>
            )}
            x
          </Accordion.ItemGroup>
        </Accordion>
      </CerberusProvider>,
    )
    const root = container.querySelector(
      '[data-scope=accordion][data-part=root]',
    )!
    const svg = root.querySelector('svg')!
    const variant = accordion.variants?.size?.[size] as {
      root: Record<string, unknown>
    }
    const rules = Object.entries(variant.root).filter(
      ([key, value]) =>
        key.startsWith('&') &&
        typeof value === 'object' &&
        scopedSelectors(key).some((selector) =>
          Array.from(root.querySelectorAll(selector)).includes(svg),
        ),
    )
    return { svg, rules: rules.map(([, value]) => value) }
  }

  test.each([
    ['sm', { h: '4', w: '4' }],
    ['lg', { h: '6', w: '6' }],
  ] as const)('should size the default indicator at %s', (size, expected) => {
    const { svg, rules } = sizeRulesFor(size, false)
    // The default chevron is rendered with `asChild`: the svg is the indicator
    expect(svg).toHaveAttribute('data-part', 'item-indicator')
    expect(rules).toEqual([expected])
  })

  test.each([
    ['sm', { h: '4', w: '4' }],
    ['lg', { h: '6', w: '6' }],
  ] as const)(
    'should size an icon inside an indicator child at %s',
    (size, expected) => {
      const { svg, rules } = sizeRulesFor(size, true)
      expect(svg.parentElement).toHaveAttribute('data-part', 'item-indicator')
      expect(svg).not.toHaveAttribute('data-part')
      expect(rules).toEqual([expected])
    },
  )

  // The migration guide's way to keep v1's 24px chevron at `sm`
  test('should pass style props from an empty indicator child to the default indicator', () => {
    const { container } = render(
      <CerberusProvider config={config}>
        <Accordion size="sm">
          <Accordion.ItemGroup value="a" heading="H">
            <Accordion.ItemIndicator h="6" w="6" />x
          </Accordion.ItemGroup>
        </Accordion>
      </CerberusProvider>,
    )
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('data-part', 'item-indicator')
    expect(svg.getAttribute('class')).toContain('h_6')
    expect(svg.getAttribute('class')).toContain('w_6')
  })

  test('should not have matched the default indicator with the v2.0 child-only selector', () => {
    const { svg } = sizeRulesFor('lg', false)
    expect(svg.matches('[data-part=item-indicator] > svg')).toBe(false)
  })
})
