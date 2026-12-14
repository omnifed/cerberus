import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import {
  Avatar,
  CerberusProvider,
  Dialog,
  PinInput,
  Tabs,
} from '@cerberus-design/react'
import { makeConfig } from '@/utils'

/**
 * `unstyled` cascades: on a provider part it removes the recipe classes from
 * every part inside it (the Cerberus `createSlotRecipeContext` wrapper in
 * `packages/react/src/internal/slot-recipe-context.ts`).
 */

const config = makeConfig()

/** Elements in `container` that still carry a class from `recipe` */
function styledParts(container: ParentNode, recipe: string) {
  // `recipe` is the recipe's `className` (Tabs uses `tab`)
  return Array.from(container.querySelectorAll('[class]')).filter((el) =>
    el.getAttribute('class')?.includes(`${recipe}__`),
  )
}

describe('unstyled cascade', () => {
  afterEach(cleanup)

  test('a styled PinInput carries recipe classes on every part', () => {
    const { container } = render(<PinInput />)
    const parts = styledParts(container, 'pin-input').map((el) =>
      el.getAttribute('data-part'),
    )
    expect(parts).toContain('root')
    expect(parts).toContain('control')
    expect(parts).toContain('input')
  })

  test('unstyled on the abstraction strips every part', () => {
    const { container } = render(<PinInput unstyled />)
    expect(container.querySelector('[data-part="input"]')).toBeInTheDocument()
    expect(styledParts(container, 'pin-input')).toHaveLength(0)
  })

  test('unstyled on Root strips parts composed inside it', () => {
    const { container } = render(
      <Tabs.Root defaultValue="one" unstyled>
        <Tabs.List>
          <Tabs.Trigger value="one">One</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="one">Content body</Tabs.Content>
      </Tabs.Root>,
    )
    expect(screen.getByText('Content body')).toBeInTheDocument()
    expect(styledParts(container, 'tab')).toHaveLength(0)
  })

  test('a part opts back in with unstyled={false}', () => {
    const { container } = render(
      <Tabs.Root defaultValue="one" unstyled>
        <Tabs.List unstyled={false}>
          <Tabs.Trigger value="one">One</Tabs.Trigger>
        </Tabs.List>
      </Tabs.Root>,
    )
    const parts = styledParts(container, 'tab').map((el) =>
      el.getAttribute('data-part'),
    )
    expect(parts).toEqual(['list'])
  })

  test('unstyled on one part leaves the rest styled', () => {
    const { container } = render(
      <Tabs.Root defaultValue="one">
        <Tabs.List>
          <Tabs.Trigger value="one" unstyled>
            One
          </Tabs.Trigger>
        </Tabs.List>
      </Tabs.Root>,
    )
    const parts = styledParts(container, 'tab').map((el) =>
      el.getAttribute('data-part'),
    )
    expect(parts).toContain('root')
    expect(parts).toContain('list')
    expect(parts).not.toContain('trigger')
  })

  test('does not leak into other compound components', () => {
    const { container } = render(
      <Tabs.Root defaultValue="one" unstyled>
        <Tabs.Content value="one">
          <Avatar.Root>
            <Avatar.Fallback>CB</Avatar.Fallback>
          </Avatar.Root>
        </Tabs.Content>
      </Tabs.Root>,
    )
    expect(styledParts(container, 'tab')).toHaveLength(0)
    expect(styledParts(container, 'avatar').length).toBeGreaterThan(0)
  })

  test('a root provider cascades into portalled parts', () => {
    render(
      <CerberusProvider config={config}>
        <Dialog.Root defaultOpen unstyled>
          <Dialog>
            <Dialog.Title>Unstyled dialog</Dialog.Title>
          </Dialog>
        </Dialog.Root>
      </CerberusProvider>,
    )
    expect(screen.getByText('Unstyled dialog')).toBeInTheDocument()
    expect(styledParts(document.body, 'dialog')).toHaveLength(0)
  })

  test('a styled root provider keeps its portalled parts styled', () => {
    render(
      <CerberusProvider config={config}>
        <Dialog.Root defaultOpen>
          <Dialog>
            <Dialog.Title>Styled dialog</Dialog.Title>
          </Dialog>
        </Dialog.Root>
      </CerberusProvider>,
    )
    expect(styledParts(document.body, 'dialog').length).toBeGreaterThan(0)
  })
})
