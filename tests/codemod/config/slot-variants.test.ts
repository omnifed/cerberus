/**
 * `SLOT_FAMILIES` (packages/codemod/src/transforms/v2/slot-variants.ts) says
 * which slots each v1 element styled with its own variants, which v2 parts
 * ignore theirs, and which slots each variant styles. The codemod drops or
 * moves variants on it, so each claim is checked against real source:
 *
 * - v1: the v1.9.0 snapshot (`tests/codemod/data/v1.9.0-exports.json`),
 *   read from the tag's `primitives.tsx` files and slot recipes
 *   (`utils/v1-recipes.ts`). A v1 abstraction, which the snapshot can't
 *   read, is listed in `V1_ABSTRACTIONS` with the line that shows it.
 * - v2: the recipes in `packages/panda-preset/src/recipes/slots`, and the
 *   `withProvider` / `withContext` calls of each component's `primitives.ts`.
 */
import { SLOT_FAMILIES, type SlotFamily } from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import {
  SNAPSHOT_FILE,
  buildV1Snapshot,
  hasV1Tag,
  type V1Snapshot,
} from '../utils/v1-snapshot'

const REPO = path.resolve(import.meta.dir, '../../..')
const COMPONENTS = path.join(REPO, 'packages/react/src/components')
const RECIPES = path.join(REPO, 'packages/panda-preset/src/recipes/slots')
const v1: V1Snapshot = JSON.parse(readFileSync(SNAPSHOT_FILE, 'utf8'))

/**
 * v1 elements the snapshot can't read: abstractions, and the `*RootProvider`s
 * v1 re-exported raw from Ark (`v1.9.0:packages/react/src/index.client.ts`),
 * which ran no recipe. Each with the slots it styled with its own variants.
 */
const V1_ABSTRACTIONS: Record<string, readonly string[]> = {
  // `<DialogContent {...props} />` (`v1.9.0:dialog/dialog.tsx`)
  Dialog: ['content'],
  // `<FieldRoot {...statusProps} {...rootProps}>` (`v1.9.0:field/field.tsx`)
  Field: ['root'],
  // `<PrimitiveInput {...fieldProps}>`, size included (`v1.9.0:field/input.tsx`)
  Input: ['input'],
  // `<FieldsetParts.Legend usage={usage}>` and `.HelperText`
  // (`v1.9.0:fieldset/fieldset.tsx`), the rest on the root
  Fieldset: ['root', 'legend', 'helperText'],
  // `<PinInputParts.Root size={size}>` and `.Input size={size}`
  // (`v1.9.0:pin-input/input.tsx`)
  PinInput: ['root', 'input'],
  // `<RadioGroupItemControl size={size} />` and `ItemText`; the rest on the
  // item (`v1.9.0:radio/radio.tsx`)
  Radio: ['itemControl', 'itemText'],
  // styleProps on the root, `palette` on every item (`v1.9.0:rating/rating.tsx`)
  Rating: ['root', 'item'],
  // `<SelectParts.Root {...rootProps}>`, `.Content size={rootProps.size}`
  // (`v1.9.0:select/select.tsx`)
  Select: ['root', 'content'],
  // `field()` with no variants: their slots at the defaults
  // (`v1.9.0:field/start-indicator.tsx`, `field/status-indicator.tsx`)
  FieldStartIndicator: [],
  FieldStatusIndicator: [],
  DialogRootProvider: [],
  FieldRootProvider: [],
  FieldsetRootProvider: [],
  PinInputRootProvider: [],
  RadioGroupRootProvider: [],
  RatingGroupRootProvider: [],
  SelectRootProvider: [],
}

/** `{ Content: 'DialogContent' }` for a v1 `*Parts` object (or `Collapsible`). */
const partsOf = (object: string) => v1.parts[object]?.members ?? {}

/** The v1 identifier a v1 element name is, through a `*Parts` member. */
function v1Identifier(name: string): string | undefined {
  if (!name.includes('.')) return name
  const [object, member] = name.split('.')
  return partsOf(object)[member] ?? undefined
}

/** `export const X = withContext(Ark.Y, 'slot')` (and `withProvider`) in v2. */
function v2Builders(): Record<string, { builder: string; slot?: string }> {
  const out: Record<string, { builder: string; slot?: string }> = {}
  for (const folder of readdirSync(COMPONENTS)) {
    let source: string
    try {
      source = readFileSync(
        path.join(COMPONENTS, folder, 'primitives.ts'),
        'utf8',
      )
    } catch {
      continue
    }
    const re =
      /(?:export )?const (\w+) = (withProvider|withRootProvider|withContext)\(\s*[\w.]+,?\s*(?:'(\w+)')?/g
    for (const [, name, builder, slot] of source.matchAll(re)) {
      out[name] = { builder, slot }
    }
    // `export const SelectRoot = SelectRootStyled as unknown as …`
    for (const [, name, styled] of source.matchAll(
      /export const (\w+) = (\w+) as\b/g,
    )) {
      if (out[styled]) out[name] = out[styled]
    }
  }
  return out
}

/** v2 `Name.Member` → the identifier `api.ts` assigns to it. */
function v2Members(): Record<string, string> {
  const out: Record<string, string> = {}
  for (const folder of readdirSync(COMPONENTS)) {
    let source: string
    try {
      source = readFileSync(path.join(COMPONENTS, folder, 'api.ts'), 'utf8')
    } catch {
      continue
    }
    for (const [, name, self, body] of source.matchAll(
      /export const (\w+) = Object\.assign\((\w+), \{([^}]*)\}\)/g,
    )) {
      out[name] = self
      for (const [, member, value] of body.matchAll(/(\w+): (\w+)/g)) {
        out[`${name}.${member}`] = value
      }
    }
  }
  return out
}

/** The v2 recipes, as the preset defines them. */
async function v2Recipes() {
  const out: Record<string, any> = {}
  for (const file of readdirSync(RECIPES)) {
    if (!file.endsWith('.ts')) continue
    Object.assign(out, await import(path.join(RECIPES, file)))
  }
  return out
}

const families = Object.entries(SLOT_FAMILIES) as [string, SlotFamily][]

describe('SLOT_FAMILIES', () => {
  test.skipIf(!hasV1Tag())('the snapshot matches the v1.9.0 tag', () => {
    const built = buildV1Snapshot()
    expect(built.primitives).toEqual(v1.primitives)
    expect(built.slotRecipes).toEqual(v1.slotRecipes)
  })

  for (const [key, family] of families) {
    describe(key, () => {
      test('its variants style the slots v1.9.0 styled', () => {
        const expected = Object.fromEntries(
          Object.entries(family.variants).map(([name, v]) => [
            name,
            { slots: [...v.slots].sort(), default: v.default },
          ]),
        )
        expect(v1.slotRecipes[family.recipe]).toEqual(expected)
      })

      test('and the same slots in v2', async () => {
        const recipe = (await v2Recipes())[family.recipe]
        const actual: Record<string, unknown> = {}
        for (const [name, values] of Object.entries<any>(recipe.variants)) {
          const slots = new Set<string>()
          for (const styles of Object.values<any>(values)) {
            for (const [slot, style] of Object.entries<any>(styles ?? {})) {
              if (style && Object.keys(style).length) slots.add(slot)
            }
          }
          actual[name] = {
            slots: [...slots].sort(),
            default: recipe.defaultVariants?.[name],
          }
        }
        expect(actual).toEqual(
          Object.fromEntries(
            Object.entries(family.variants).map(([name, v]) => [
              name,
              { slots: [...v.slots].sort(), default: v.default },
            ]),
          ),
        )
        expect(recipe.compoundVariants ?? []).toEqual([])
      })

      test('each v1 element styled the slots it lists', () => {
        const wrong: string[] = []
        for (const [name, slots] of Object.entries(family.v1)) {
          const identifier = v1Identifier(name) ?? name
          const primitive = v1.primitives[identifier]
          const expected = primitive
            ? primitive.recipe === family.recipe && primitive.slot
              ? [primitive.slot]
              : []
            : V1_ABSTRACTIONS[identifier]
          if (expected === undefined) {
            wrong.push(`${name}: not a v1 primitive or a listed abstraction`)
          } else if ([...slots].sort().join() !== [...expected].sort().join()) {
            wrong.push(`${name}: ${slots} (v1: ${expected})`)
          }
          if (!name.includes('.') && v1.exports[name] !== 'value') {
            wrong.push(`${name}: not a v1 export`)
          }
        }
        expect(wrong).toEqual([])
      })

      test('it lists every v1 primitive of the recipe', () => {
        const listed = new Set(Object.keys(family.v1))
        const missing = Object.entries(v1.primitives)
          .filter(
            ([name, p]) => p.recipe === family.recipe && !listed.has(name),
          )
          .map(([name]) => name)
        expect(missing).toEqual([])
      })

      test('its v2 parts are withContext with that slot, its roots withProvider', () => {
        const builders = v2Builders()
        const members = v2Members()
        const wrong: string[] = []
        for (const [name, slot] of Object.entries(family.v2Parts)) {
          // `Dialog` is `DialogEl`, which renders `Dialog.Content` with its props
          const identifier =
            name === 'Dialog' ? members['Dialog.Content'] : members[name]
          const built = builders[identifier]
          if (built?.builder !== 'withContext' || built.slot !== slot) {
            wrong.push(`${name} (${identifier}): ${JSON.stringify(built)}`)
          }
        }
        for (const name of family.v2Roots) {
          const identifier = members[name]
          // An abstraction root passes its props to its `Root`
          const root = builders[identifier]
            ? identifier
            : members[`${name}.Root`]
          const built = builders[root]
          if (
            !built ||
            !['withProvider', 'withRootProvider'].includes(built.builder)
          ) {
            wrong.push(`${name} (${identifier}): ${JSON.stringify(built)}`)
          }
        }
        expect(wrong).toEqual([])
      })
    })
  }

  test('a v2 part that reads its own variant first does', () => {
    // The radio and the input style themselves with their own `size`, and
    // fall back to the root's (`radio/radio.tsx`, `field/input-group.tsx`)
    const own = families.flatMap(([, f]) => Object.keys(f.v2Own ?? {}))
    expect(own.sort()).toEqual(['Input', 'Radio'])
    const radio = readFileSync(path.join(COMPONENTS, 'radio/radio.tsx'), 'utf8')
    const input = readFileSync(
      path.join(COMPONENTS, 'field/input-group.tsx'),
      'utf8',
    )
    expect(radio).toContain('const sized = size ? radioGroup({ size }) : null')
    expect(input).toContain('const sized = size ? field({ size }) : null')
  })
})
