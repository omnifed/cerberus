/**
 * Inline `code` styles shared by MDX paragraphs, lists and headings, so a
 * snippet looks the same wherever it appears.
 */

const inlineCodeBase = {
  bgColor: 'page.surface.100',
  color: 'success.text.100',
  fontVariationSettings: "'slnt' -3, 'CASL' 1, 'CRSV' 0, 'MONO' 0",
  letterSpacing: 'initial!',
  px: 'sm',
  py: 'xs',
  rounded: 'md',
} as const

/** Inline code in body text: paragraphs and list items. */
export const inlineCode = {
  ...inlineCodeBase,
  textStyle: 'mono-xs',
} as const

/** Inline code in headings: keeps the mono font but scales with the heading. */
export const headingInlineCode = {
  ...inlineCodeBase,
  fontFamily: 'mono',
  fontSize: '0.85em',
  py: '0.1em',
} as const
