import { defineRecipe } from '@pandacss/dev'
import type { RecipeConfig, RecipeVariantRecord } from '@pandacss/types'
import { danger, page, secondaryAction } from './shared/palettes'
import { base } from './shared/tag.base'

/**
 * This module contains the closableTag recipe.
 * @module
 */

/**
 * The palettes of a closable tag. `action` isn't one (#2929): it's the
 * filled `tag` recipe's `secondaryAction`, and no other Tag has it, as in v1.
 */
const closableTagPalettes = { secondaryAction, page, danger }

/**
 * Figma "skeleton": a `pending` tag (`data-pending`) is neutral, whatever its
 * palette, and shows a placeholder bar instead of its label and close button.
 * Each palette's compound variant carries it: Panda emits no CSS for a
 * compound variant that sets only `usage`.
 */
const pending = {
  filled: {
    '&[data-pending]': {
      bgColor: 'page.bg.100',
      borderColor: 'transparent',
      pe: 'md',
    },
  },
  outlined: {
    '&[data-pending]': {
      borderColor: 'page.border.initial',
      pe: 'md',
    },
  },
}

/**
 * Styles for the ClosableTag component, from the closable Tag Figma (node
 * 8609-31704). Each palette pairs its own tokens: every text color passes
 * WCAG AA, and AAA where noted, in each theme, light and dark.
 * @definition [Tag docs](https://cerberus.digitalu.design/react/tags)
 */
export const closableTag: RecipeConfig<RecipeVariantRecord> = defineRecipe({
  className: 'closable-tag',
  description: 'WCAG Level AA compliant closable tag styles.',
  jsx: [
    'Tag',
    'Tag.Closable',
    'Tag.ClosableRoot',
    'ClosableTag',
    'ClosableTagRoot',
  ],

  base: {
    ...base,
    border: '1px solid',
    fontWeight: 400,
    h: '2rem',
    ps: 'md',
    pe: 0,
    rounded: 'full',
    textStyle: 'label-sm',
  },

  variants: {
    palette: closableTagPalettes,

    usage: {
      filled: {},
      outlined: {
        bgColor: 'transparent',
      },
    },
  },

  compoundVariants: [
    // Figma "action, primary": text ≥ 7:1 (AAA)
    {
      palette: 'secondaryAction',
      usage: 'filled',
      css: {
        ...pending.filled,
        bgColor: 'secondaryAction.bg.initial',
        borderColor: 'secondaryAction.border.initial',
        color: 'action.text.inverse',
      },
    },
    // Figma "action, outlined": text ≥ 15:1, border ≥ 5:1
    {
      palette: 'secondaryAction',
      usage: 'outlined',
      css: {
        ...pending.outlined,
        borderColor: 'action.border.initial',
        color: 'action.text.inverse',
      },
    },
    // Figma "page, primary": text ≥ 10:1
    {
      palette: 'page',
      usage: 'filled',
      css: {
        ...pending.filled,
        bgColor: 'page.bg.100',
        borderColor: 'page.border.200',
        color: 'action.text.inverse',
      },
    },
    // Figma "page, outlined": text ≥ 15:1
    {
      palette: 'page',
      usage: 'outlined',
      css: {
        ...pending.outlined,
        borderColor: 'page.border.200',
        color: 'action.text.inverse',
      },
    },
    // No Figma: the "action, primary" layout in danger tokens. text.100 on
    // surface.100 is ≥ 6.9:1; v2.0's text.inverse on bg.initial was < 3.7:1
    {
      palette: 'danger',
      usage: 'filled',
      css: {
        ...pending.filled,
        bgColor: 'danger.surface.100',
        borderColor: 'danger.border.initial',
        color: 'danger.text.100',
      },
    },
    // text ≥ 7.8:1, border ≥ 3:1
    {
      palette: 'danger',
      usage: 'outlined',
      css: {
        ...pending.outlined,
        borderColor: 'danger.border.initial',
        color: 'danger.text.100',
      },
    },
  ],

  defaultVariants: {
    palette: 'secondaryAction',
    usage: 'filled',
  },
})
