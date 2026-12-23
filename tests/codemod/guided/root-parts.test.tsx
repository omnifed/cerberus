/**
 * Holds the codemod's list of parts and roots (`guided/root-parts.ts`) against
 * the real components: a new part, or a root that stops being one, fails here.
 */
import { ROOT_FAMILIES, ROOT_PARTS } from '@cerberus-design/codemod'
import * as cerberus from '@cerberus-design/react'
import {
  CerberusProvider,
  createSelectCollection,
  defineIcons,
  makeSystemConfig,
} from '@cerberus-design/react'
import { act, cleanup, render } from '@testing-library/react'
import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import { Component, type ElementType, type ReactNode } from 'react'

type Module = Record<string, unknown>
const isComponent = (value: unknown): value is ElementType =>
  typeof value === 'function' ||
  Boolean(value && typeof value === 'object' && '$$typeof' in value)

const all = new Map<string, ElementType>()
for (const [name, value] of Object.entries(cerberus as Module)) {
  if (!/^[A-Z]/.test(name) || !value) continue
  if (isComponent(value)) all.set(name, value)
  for (const [key, part] of Object.entries(value as Module)) {
    if (/^[A-Z]/.test(key) && isComponent(part)) all.set(`${name}.${key}`, part)
  }
}

const config = makeSystemConfig({ icons: defineIcons({}) })
const SAMPLE = {
  open: true,
  defaultOpen: true,
  collection: createSelectCollection([{ label: 'a', value: 'a' }]),
  slideCount: 1,
  heading: 'x',
  label: 'x',
  id: 'x',
  status: 'todo',
}

/** What rendering throws, or null. */
async function thrown(node: ReactNode): Promise<string | null> {
  let message: string | null = null
  class Boundary extends Component<{ children: ReactNode }> {
    state = { failed: false }
    static getDerivedStateFromError = () => ({ failed: true })
    componentDidCatch(error: Error) {
      message ??= String(error?.message ?? error)
    }
    render() {
      return this.state.failed ? null : this.props.children
    }
  }
  try {
    await act(async () => {
      render(
        <CerberusProvider config={config}>
          <Boundary>{node}</Boundary>
        </CerberusProvider>,
      )
    })
  } catch (error) {
    message ??= String(error)
  }
  cleanup()
  return message
}

const NO_ROOT = /createSlotRecipeContext\("(\w+)"\)/
const quiet: Array<{ mockRestore: () => void }> = []
beforeAll(() => {
  quiet.push(
    spyOn(console, 'error').mockImplementation(() => {}),
    spyOn(console, 'warn').mockImplementation(() => {}),
  )
})
afterAll(() => quiet.forEach((spy) => spy.mockRestore()))

test('every part that needs a root is in the list, in one family', async () => {
  const recipes = new Map<string, Set<string>>()
  const missing: string[] = []
  for (const [name, Part] of all) {
    const recipe = NO_ROOT.exec((await thrown(<Part />)) ?? '')?.[1]
    // Toasts come from the toaster, never from an app's own JSX
    if (!recipe || recipe === 'toast') continue
    const family = ROOT_PARTS.get(name)?.family
    if (!family) missing.push(name)
    else recipes.set(family, (recipes.get(family) ?? new Set()).add(recipe))
  }
  expect(missing).toEqual([])
  for (const [family, found] of recipes) {
    expect([family, found.size]).toEqual([family, 1])
  }
}, 60_000)

test('every part in the list throws alone', async () => {
  const fine: string[] = []
  for (const name of ROOT_PARTS.keys()) {
    const Part = all.get(name)
    if (!Part || (await thrown(<Part />)) === null) fine.push(name)
  }
  expect(fine).toEqual([])
}, 60_000)

describe('every root', () => {
  test.each(Object.entries(ROOT_FAMILIES))(
    '%s provides for its parts',
    async (_, { roots, lone, parts }) => {
      let recipe = ''
      let Probe: ElementType | undefined
      for (const name of [...lone, ...parts]) {
        const Part = all.get(name) as ElementType
        recipe = NO_ROOT.exec((await thrown(<Part />)) ?? '')?.[1] ?? ''
        Probe = Part
        if (recipe) break
      }
      expect(recipe).not.toBe('')
      for (const name of roots) {
        const Root = all.get(name)
        expect([name, Boolean(Root)]).toEqual([name, true])
        // It needs a machine from the app
        if (!Root || !Probe || name.endsWith('.RootProvider')) continue
        const message = await thrown(
          <Root {...SAMPLE}>
            <Probe />
          </Root>,
        )
        expect([name, NO_ROOT.exec(message ?? '')?.[1] === recipe]).toEqual([
          name,
          false,
        ])
      }
    },
    20_000,
  )
})
