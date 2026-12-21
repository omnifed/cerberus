/**
 * Type tests for `<Tag>` (#2922). `pnpm --filter tests lint:ts` compiles this
 * file with `strict: true` and with `strict: false` (no `strictNullChecks`),
 * so every valid case must compile and every `@ts-expect-error` must fail in
 * both modes.
 */
import {
  ClosableTag,
  FilledTag,
  Tag,
  type ClosableTagProps,
  type FilledTagProps,
  type GradientTagProps,
  type TagProps,
  type TagClosableRootProps,
  type TagRootProps,
} from '@cerberus-design/react'

declare const flag: boolean
declare const palette: 'page' | 'danger'
declare const actionPalette: 'secondaryAction' | 'info'
declare const usage: FilledTagProps['usage']
declare const rootPalette: TagRootProps['palette']
declare const tagPalette: TagProps['palette']
declare const rootProps: TagRootProps
declare const filledProps: FilledTagProps
declare const gradientProps: GradientTagProps
declare const closableProps: ClosableTagProps
declare const tagProps: TagProps
const onClose = () => {}

const statusProps: Record<'paid' | 'refunded', TagRootProps> = {
  paid: { palette: 'info', usage: 'outlined' },
  refunded: { usage: 'outlined' },
}

export const filled = [
  <Tag key="literal" palette="page">
    Tag
  </Tag>,
  <Tag key="variants" palette="warning" shape="pill" usage="outlined" gap="xs">
    Tag
  </Tag>,
  <Tag key="variable" palette={palette}>
    Tag
  </Tag>,
  <Tag key="conditional" palette={flag ? 'info' : 'page'} shape="pill">
    Tag
  </Tag>,
  <Tag key="root-palette" palette={rootPalette}>
    Tag
  </Tag>,
  // A `TagProps['palette']` value, as in the data grid demos
  <Tag key="tag-palette" palette={tagPalette}>
    Tag
  </Tag>,
  <Tag key="spread" {...rootProps}>
    Tag
  </Tag>,
  <Tag key="spread-shape" {...rootProps} shape="square">
    Tag
  </Tag>,
  <Tag key="record" {...statusProps.paid}>
    Tag
  </Tag>,
  <Tag key="filled-props" {...filledProps} />,
  <Tag key="no-props">Tag</Tag>,
]

// #2921: filled and outlined tags have the `secondaryAction` palette, so the
// filled overload takes it without the closable member of `TagProps`
export const secondaryAction = [
  <Tag key="filled" palette="secondaryAction">
    Tag
  </Tag>,
  <Tag key="outlined" palette="secondaryAction" usage="outlined">
    Tag
  </Tag>,
  <Tag key="square" palette="secondaryAction" shape="square" usage="filled">
    Tag
  </Tag>,
  <Tag key="variable" palette={actionPalette} usage={usage}>
    Tag
  </Tag>,
  <Tag key="conditional" palette={flag ? 'secondaryAction' : 'page'}>
    Tag
  </Tag>,
  <Tag key="closable" palette="secondaryAction" onClick={onClose}>
    Tag
  </Tag>,
]
export const filledSecondaryAction: FilledTagProps = {
  palette: 'secondaryAction',
}
export const outlinedSecondaryAction: TagRootProps = {
  palette: 'secondaryAction',
  usage: 'outlined',
}
export const secondaryActionPalette: NonNullable<TagRootProps['palette']> =
  'secondaryAction'

export const gradient = [
  <Tag key="literal" gradient="charon-light">
    Tag
  </Tag>,
  <Tag
    key="conditional"
    gradient={flag ? 'nyx-dark' : 'hades-light'}
    shape="square"
  >
    Tag
  </Tag>,
  <Tag key="outlined" gradient="styx-dark" usage="outlined" />,
  <Tag key="gradient-props" {...gradientProps} />,
]

export const closable = [
  <Tag key="literal" palette="danger" onClick={onClose}>
    Tag
  </Tag>,
  <Tag key="pending" onClick={onClose} pending>
    Tag
  </Tag>,
  <Tag key="closable-props" {...closableProps} onClick={onClose} />,
]

export const unions = [<Tag key="tag-props" {...tagProps} />]

// Not caught: `gradient` with `palette` or `usage="filled"`. The filled
// overload takes `gradient` as Panda's style prop, so `TagRootProps` values
// spread into `<Tag>`.
export const invalid = [
  // @ts-expect-error: not a tag palette
  <Tag key="palette" palette="nope" />,
  // @ts-expect-error: not a tag shape
  <Tag key="shape" shape="round" />,
  // @ts-expect-error: a gradient tag can't be closable
  <Tag key="gradient-close" gradient="charon-light" onClick={onClose} />,
  // @ts-expect-error: Tag is a span, not a button
  <Tag key="disabled" disabled />,
]

// @ts-expect-error: `TagRootProps` has no `onClick`: with one, `<Tag>` is closable
export const clickableRoot: TagRootProps = { onClick: onClose }

// #2929: each Tag kind's palettes, pinned. Every Tag palette is a variant of
// the recipe that styles it (tests/panda-preset/recipes/palette-coverage), and
// no Tag has `action`, as in v1.

/** The literal values of a variant prop, without its responsive forms. */
type Values<T> = Extract<NonNullable<T>, string>
/** `true` only when `A` and `B` are the same type. */
type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false

type FilledPalette =
  | 'page'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'secondaryAction'
type ClosablePalette = 'secondaryAction' | 'page' | 'danger'

export const palettes: [
  Equal<Values<FilledTagProps['palette']>, FilledPalette>,
  Equal<Values<TagRootProps['palette']>, FilledPalette>,
  Equal<Values<TagProps['palette']>, FilledPalette>,
  Equal<Values<ClosableTagProps['palette']>, ClosablePalette>,
  Equal<Values<TagClosableRootProps['palette']>, ClosablePalette>,
  // A gradient tag has no palette
  Equal<Values<GradientTagProps['palette']>, never>,
] = [true, true, true, true, true, true]

export const closablePalettes = [
  <Tag key="filled" palette="secondaryAction" onClick={onClose}>
    Tag
  </Tag>,
  <Tag
    key="outlined"
    palette="secondaryAction"
    usage="outlined"
    onClick={onClose}
  >
    Tag
  </Tag>,
  <Tag key="page" palette="page" onClick={onClose}>
    Tag
  </Tag>,
  <Tag key="page-outlined" palette="page" usage="outlined" onClick={onClose}>
    Tag
  </Tag>,
  <Tag
    key="danger-outlined"
    palette="danger"
    usage="outlined"
    onClick={onClose}
  >
    Tag
  </Tag>,
  <Tag.Closable key="part" palette="page" usage="outlined" onClick={onClose}>
    Tag
  </Tag.Closable>,
  // `onClick` stays optional on the closable abstraction
  <Tag.Closable key="no-click" palette="danger">
    Tag
  </Tag.Closable>,
]

export const noAction = [
  // @ts-expect-error: no Tag has the action palette (filled)
  <Tag key="filled" palette="action" />,
  // @ts-expect-error: no Tag has the action palette (outlined)
  <Tag key="outlined" palette="action" usage="outlined" />,
  // @ts-expect-error: no Tag has the action palette (closable)
  <Tag key="closable" palette="action" onClick={onClose} />,
  // @ts-expect-error: no Tag has the action palette (closable, outlined)
  <Tag
    key="closable-outlined"
    palette="action"
    usage="outlined"
    onClick={onClose}
  />,
  // @ts-expect-error: no Tag has the action palette (gradient)
  <Tag key="gradient" palette="action" gradient="charon-light" />,
  // @ts-expect-error: no Tag has the action palette (Tag.Root)
  <Tag.Root key="root" palette="action" />,
  // @ts-expect-error: no Tag has the action palette (Tag.Closable)
  <Tag.Closable key="part" palette="action" onClick={onClose} />,
  // @ts-expect-error: no Tag has the action palette (Tag.ClosableRoot)
  <Tag.ClosableRoot key="closable-root" palette="action" />,
  // @ts-expect-error: no Tag has the action palette (FilledTag, v1 name)
  <FilledTag key="v1-filled" palette="action" />,
  // @ts-expect-error: no Tag has the action palette (ClosableTag, v1 name)
  <ClosableTag key="v1-closable" palette="action" onClick={onClose} />,
]

// @ts-expect-error: a filled palette isn't always a closable one (info)
export const closableTagPalette = <Tag palette={tagPalette} onClick={onClose} />

// @ts-expect-error: `TagProps` has no action palette
export const actionTagProps: TagProps = { palette: 'action' }
// @ts-expect-error: `ClosableTagProps` has no action palette
export const actionClosableProps: ClosableTagProps = { palette: 'action' }
