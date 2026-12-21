/**
 * Every palette (and gradient) a component's props accept must be a variant
 * of the recipe that styles it. Otherwise the value type-checks and renders
 * with no palette class, as filled `secondaryAction` tags did after the Tag
 * split (#2921).
 *
 * `valuesOf` checks each list below both ways: it rejects a value the type
 * doesn't have and a list that misses one, so adding a palette to a type
 * fails `pnpm lint` here until the list follows. The tests then check each
 * value against the recipe at runtime.
 */
import type {
  AdmonitionProps,
  ButtonProps,
  ClosableTagProps,
  FilledTagProps,
  GradientTagProps,
  IconButtonProps,
  RatingProps,
  SliderProps,
  TabsRootProps,
  TagProps,
  TagRootProps,
} from '@cerberus-design/react'
import { recipes, slotRecipes } from '@cerberus/panda-preset'
import { describe, expect, test } from 'bun:test'
import type { ColorPalette } from 'styled-system/types'

/** The literal values of a variant prop, without its responsive forms. */
type Values<T> = Extract<NonNullable<T>, string>

/** `true` only when `List` holds every member of `T`. */
type Exhaustive<T, List extends readonly unknown[]> = [
  Exclude<T, List[number]>,
] extends [never]
  ? true
  : { missing: Exclude<T, List[number]> }

/**
 * The values of `T`, listed: each must be a `T` and every `T` must be there
 * (`true` type-checks only then).
 */
const valuesOf =
  <T>() =>
  <const List extends readonly T[]>(list: List, _all: Exhaustive<T, List>) =>
    list

// Tag ------------------------------------------------------------------

type FilledPalette = Values<FilledTagProps['palette']>
const FILLED_TAG = valuesOf<FilledPalette>()(
  ['page', 'info', 'success', 'warning', 'danger', 'secondaryAction'],
  true,
)

type RootPalette = Values<TagRootProps['palette']>
const TAG_ROOT = valuesOf<RootPalette>()(FILLED_TAG, true)

type ClosablePalette = Values<ClosableTagProps['palette']>
const CLOSABLE_TAG = valuesOf<ClosablePalette>()(
  ['secondaryAction', 'page', 'danger'],
  true,
)

type Gradient = Values<GradientTagProps['gradient']>
const GRADIENT_TAG = valuesOf<Gradient>()(
  [
    'amphiaraus-dark',
    'amphiaraus-light',
    'asphodel-light',
    'asphodel-dark',
    'charon-light',
    'charon-dark',
    'hades-light',
    'hades-dark',
    'nyx-light',
    'nyx-dark',
    'styx-light',
    'styx-dark',
    'thanatos-light',
    'thanatos-dark',
  ],
  true,
)

/**
 * `<Tag>` takes a `TagProps['palette']` value without `onClick` and renders
 * it as a filled tag, so every one must be a `tag` palette. Until #2929 the
 * closable-only `action` wasn't.
 */
type TagPalette = Values<TagProps['palette']>
const TAG_PROPS = valuesOf<TagPalette>()(
  ['page', 'info', 'success', 'warning', 'danger', 'secondaryAction'],
  true,
)

// Other components ------------------------------------------------------
// Not listed: Avatar's `gradient` is also Panda's `gradient` style prop, so
// its type is any string, and Notification renders with the `toast` recipe
// (the `notification` recipe's palettes have no component).

type ButtonPalette = Values<ButtonProps['palette']>
const BUTTON = valuesOf<ButtonPalette>()(
  ['action', 'secondaryAction', 'info', 'success', 'warning', 'danger'],
  true,
)

type IconButtonPalette = Values<IconButtonProps['palette']>
const ICON_BUTTON = valuesOf<IconButtonPalette>()(
  ['action', 'secondaryAction', 'info', 'success', 'warning', 'danger'],
  true,
)

type AdmonitionPalette = Values<AdmonitionProps['palette']>
const ADMONITION = valuesOf<AdmonitionPalette>()(
  ['page', 'info', 'success', 'warning', 'danger'],
  true,
)

type RatingPalette = Values<RatingProps['palette']>
const RATING = valuesOf<RatingPalette>()(['action', 'warning'], true)

type SliderPalette = Values<SliderProps['palette']>
const SLIDER = valuesOf<SliderPalette>()(
  ['action', 'info', 'success', 'warning', 'danger'],
  true,
)

type TabsPalette = Values<TabsRootProps['palette']>
const TABS = valuesOf<TabsPalette>()(['action', 'secondaryAction'], true)

// Color palettes --------------------------------------------------------

/**
 * The color palettes Panda builds from the theme's `colorPalette.include`.
 * A recipe palette that isn't one gets no `colorPalette.*` variables: until
 * #2921, `secondary-action.*` never matched the `secondaryAction` tokens, so
 * every `secondaryAction` style built on `colorPalette` was unstyled.
 */
type Palette = Exclude<ColorPalette, `${string}.${string}`>
const COLOR_PALETTES = valuesOf<Palette>()(
  ['page', 'action', 'secondaryAction', 'info', 'success', 'warning', 'danger'],
  true,
)

/** The `colorPalette` each option of a recipe's palette variant sets. */
function variantPalettes(recipe: any): [string, unknown][] {
  return Object.entries(recipe?.variants?.palette ?? {}).flatMap(
    ([option, style]: [string, any]) => {
      const styles = 'colorPalette' in style ? [style] : Object.values(style)
      return styles
        .filter((slot: any) => slot && 'colorPalette' in slot)
        .map((slot: any): [string, unknown] => [option, slot.colorPalette])
    },
  )
}

// Recipes ---------------------------------------------------------------

/** The options of a recipe's variant. */
const options = (
  recipe: { variants?: Record<string, Record<string, unknown>> } | undefined,
  variant: string,
) => Object.keys(recipe?.variants?.[variant] ?? {})

const CASES: [string, readonly string[], string[]][] = [
  ['FilledTagProps palette → tag', FILLED_TAG, options(recipes.tag, 'palette')],
  ['TagRootProps palette → tag', TAG_ROOT, options(recipes.tag, 'palette')],
  ["TagProps['palette'] → tag", TAG_PROPS, options(recipes.tag, 'palette')],
  [
    'ClosableTagProps palette → closableTag',
    CLOSABLE_TAG,
    options(recipes.closableTag, 'palette'),
  ],
  [
    'GradientTagProps gradient → gradientTag',
    GRADIENT_TAG,
    options(recipes.gradientTag, 'gradient'),
  ],
  ['ButtonProps palette → button', BUTTON, options(recipes.button, 'palette')],
  [
    'IconButtonProps palette → iconButton',
    ICON_BUTTON,
    options(recipes.iconButton, 'palette'),
  ],
  [
    'AdmonitionProps palette → admonition',
    ADMONITION,
    options(slotRecipes.admonition, 'palette'),
  ],
  [
    'RatingProps palette → ratingGroup',
    RATING,
    options(slotRecipes.ratingGroup, 'palette'),
  ],
  [
    'SliderProps palette → slider',
    SLIDER,
    options(slotRecipes.slider, 'palette'),
  ],
  ['TabsRootProps palette → tabs', TABS, options(slotRecipes.tabs, 'palette')],
  // Components that pass their palette on to an IconButton
  [
    'a closable tag’s palette (page, secondaryAction → action) → its close IconButton',
    CLOSABLE_TAG.map((palette) => (palette === 'danger' ? palette : 'action')),
    options(recipes.iconButton, 'palette'),
  ],
  [
    'an Admonition’s palette (page → action) → its close IconButton',
    ADMONITION.filter((palette) => palette !== 'page'),
    options(recipes.iconButton, 'palette'),
  ],
]

describe('palette coverage', () => {
  test.each(CASES)('%s', (_name, values, variants) => {
    expect(variants.length).toBeGreaterThan(0)
    expect(values.filter((value) => !variants.includes(value))).toEqual([])
  })

  test.each([...Object.entries(recipes), ...Object.entries(slotRecipes)] as [
    string,
    unknown,
  ][])(
    '%s: every palette option sets a Panda color palette',
    (_name, recipe) => {
      for (const [option, palette] of variantPalettes(recipe)) {
        expect([option, COLOR_PALETTES.includes(palette as Palette)]).toEqual([
          option,
          true,
        ])
      }
    },
  )

  // #2929: no Tag has `action`, as in v1
  test('no Tag recipe or Tag type has the action palette', () => {
    const all: string[] = [...TAG_PROPS, ...CLOSABLE_TAG, ...FILLED_TAG]
    expect(all).not.toContain('action')
    expect(options(recipes.tag, 'palette')).not.toContain('action')
    expect(options(recipes.closableTag, 'palette')).not.toContain('action')
  })

  // Every closable palette pairs its own tokens in each usage (#2929)
  test.each(
    CLOSABLE_TAG.flatMap((palette) =>
      ['filled', 'outlined'].map((usage) => [palette, usage]),
    ),
  )('the closable tag styles %s %s', (palette, usage) => {
    const styled = recipes.closableTag.compoundVariants?.find(
      (variant: any) => variant.palette === palette && variant.usage === usage,
    )
    expect(styled?.css).toMatchObject({
      borderColor: expect.any(String),
      color: expect.any(String),
    })
  })

  test('the filled tag style has a secondaryAction pairing', () => {
    // secondaryAction has no surface tokens, so the filled style can't use
    // `colorPalette.surface.200`
    expect(recipes.tag.variants?.usage.filled).toMatchObject({
      _secondaryActionPalette: {
        bgColor: 'secondaryAction.bg.initial',
        color: 'secondaryAction.text.100',
      },
    })
  })
})
