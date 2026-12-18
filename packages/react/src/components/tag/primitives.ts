import type { ComponentProps } from 'react'
import { closableTag, gradientTag, tag } from 'styled-system/recipes'
import { cerberus } from '../../system/index'

/**
 * This module contains the Tag component primitives. Each one is a `<span>`
 * styled by its own plain (non-slot) recipe; all render the same
 * `data-scope="tag"` / `data-part="root"` attributes.
 * @module @cerberus/react/components/tag/primitives
 */

const defaultProps = { 'data-scope': 'tag', 'data-part': 'root' }

// Root (filled) --------------------------------------------

/**
 * `Tag.Root`'s props, without `onClick`: a filled tag is not interactive, and
 * `<Tag>` renders a closable tag when `onClick` is set, so `TagRootProps`
 * values spread into `<Tag>` as filled tags (as in v1).
 */
export type TagRootProps = Omit<ComponentProps<typeof TagRoot>, 'onClick'>
export const TagRoot = cerberus('span', tag, { defaultProps })

// Gradient -------------------------------------------------

/**
 * `Tag.Gradient`'s props, without `onClick`: a gradient tag is not closable.
 */
export type TagGradientProps = Omit<
  ComponentProps<typeof TagGradient>,
  'onClick'
>
export const TagGradient = cerberus('span', gradientTag, { defaultProps })

// ClosableRoot ---------------------------------------------

export type TagClosableRootProps = ComponentProps<typeof TagClosableRoot>
export const TagClosableRoot = cerberus('span', closableTag, { defaultProps })

// v1 names of the primitives
export const FilledTag = TagRoot
export const GradientTag = TagGradient
export const ClosableTagRoot = TagClosableRoot
