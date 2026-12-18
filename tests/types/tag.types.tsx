/**
 * Type tests for `<Tag>` (#2922). `pnpm --filter tests lint:ts` compiles this
 * file with `strict: true` and with `strict: false` (no `strictNullChecks`),
 * so every valid case must compile and every `@ts-expect-error` must fail in
 * both modes.
 */
import {
  Tag,
  type ClosableTagProps,
  type FilledTagProps,
  type GradientTagProps,
  type TagProps,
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
  // @ts-expect-error: closable tags have no page palette
  <Tag key="closable-page" palette="page" onClick={onClose} />,
  // @ts-expect-error: Tag is a span, not a button
  <Tag key="disabled" disabled />,
]

// @ts-expect-error: `TagRootProps` has no `onClick`: with one, `<Tag>` is closable
export const clickableRoot: TagRootProps = { onClick: onClose }
