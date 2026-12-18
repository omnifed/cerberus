import type { JSX } from 'react'
import { TagClosable, type ClosableTagProps } from './closable'
import {
  TagGradient,
  TagRoot,
  type TagGradientProps,
  type TagRootProps,
} from './primitives'

/**
 * The props of a filled `<Tag>`: `Tag.Root`'s props, without `onClick`.
 *
 * `gradient` stays allowed because it is also a Panda style prop on
 * `Tag.Root`, so a `TagRootProps` value spreads into `<Tag>`. A truthy
 * `gradient` renders a gradient tag.
 */
export type FilledTagProps = TagRootProps & {
  onClick?: never
}

/**
 * The props of a gradient `<Tag>`: `Tag.Gradient`'s props, without `palette`
 * or `onClick`.
 */
export type GradientTagProps = TagGradientProps & {
  palette?: never
  onClick?: never
}

/**
 * The gradient overload of `<Tag>`: it matches only when `gradient` is set.
 * `GradientTagProps` keeps `gradient` optional, so a `TagProps['palette']`
 * value still type-checks against the `TagProps` union.
 */
type GradientTagElProps = GradientTagProps & {
  gradient: NonNullable<GradientTagProps['gradient']>
}

/**
 * The closable overload of `<Tag>`: it matches only when `onClick` is set,
 * because that's when `<Tag>` renders `Tag.Closable`. `onClick` stays
 * optional everywhere else: without it, `<Tag>` is a filled or gradient tag.
 */
type ClosableTagElProps = ClosableTagProps & {
  onClick: NonNullable<ClosableTagProps['onClick']>
}

export type TagProps = FilledTagProps | GradientTagProps | ClosableTagProps

/**
 * A tag whose `palette` is typed `TagProps['palette']`, which includes the
 * closable palettes. With `strictNullChecks`, TypeScript checks such a value
 * against the `TagProps` union one palette at a time; this overload gives the
 * same result without it.
 */
type TagPaletteProps = Omit<FilledTagProps, 'palette'> & {
  palette?: TagProps['palette']
}

/**
 * The Tag component is used to display a meta descriptions. It renders
 * `Tag.Closable` when `onClick` is set, `Tag.Gradient` when `gradient` is set,
 * and `Tag.Root` otherwise.
 *
 * Each kind of tag is its own overload rather than one `TagProps` union, so
 * literal and variable palettes type-check with or without `strictNullChecks`.
 * @see https://cerberus.digitalu.design/docs/components/tag
 * @example
 * ```tsx
 * <Tag>Tag</Tag>
 * ```
 */
export function TagEl(props: ClosableTagElProps): JSX.Element
export function TagEl(props: GradientTagElProps): JSX.Element
export function TagEl(props: FilledTagProps): JSX.Element
export function TagEl(props: TagPaletteProps): JSX.Element
export function TagEl(props: TagProps): JSX.Element
export function TagEl(props: TagProps | TagPaletteProps): JSX.Element {
  if (isClosableTag(props)) {
    return <TagClosable {...props} />
  }

  if (props.gradient) {
    return <TagGradient {...(props as TagGradientProps)} />
  }

  const filled = props as FilledTagProps
  return <TagRoot data-palette={filled.palette ?? 'page'} {...filled} />
}

function isClosableTag(
  props: TagProps | TagPaletteProps,
): props is ClosableTagProps {
  return 'onClick' in props && typeof props.onClick !== 'undefined'
}
