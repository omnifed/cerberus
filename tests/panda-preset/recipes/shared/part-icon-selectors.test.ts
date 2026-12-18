import { describe, test, expect } from 'bun:test'
import { recipes, slotRecipes } from '@cerberus/panda-preset'

// An abstraction that renders a part with `asChild` around an icon puts the
// `data-part` on the `<svg>` itself, so `[data-part=x] > svg` never reaches
// it (#2915). Every rule that targets an icon inside a part must also target
// the part as the `<svg>` (use `partIcon()` from `recipes/shared/selectors`).
const CHILD_ICON = /\[data-part=([\w-]+)\]\s*>\s*svg/g

function collectSelectors(
  value: unknown,
  path: string[],
  out: [string, string][],
) {
  if (!value || typeof value !== 'object') return
  for (const [key, child] of Object.entries(value)) {
    if (key.includes('&')) out.push([[...path, key].join(' / '), key])
    collectSelectors(child, [...path, key], out)
  }
}

describe('part icon selectors', () => {
  const selectors: [string, string][] = []
  collectSelectors({ ...recipes, ...slotRecipes }, [], selectors)

  test('should find the recipe selectors to check', () => {
    expect(selectors.length).toBeGreaterThan(0)
  })

  test('should target a part rendered as the svg wherever it targets an svg inside the part', () => {
    const misses = selectors.flatMap(([where, selector]) =>
      [...selector.matchAll(CHILD_ICON)]
        .filter(([, part]) => !selector.includes(`svg[data-part=${part}]`))
        .map(() => where),
    )
    expect(misses).toEqual([])
  })
})
