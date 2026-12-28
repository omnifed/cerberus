/** The v2 migration guide on the docs site. */
export const GUIDE_URL =
  'https://cerberus.digitalu.design/docs/get-started/migrating-to-v2'

/** A link to one section of the migration guide. */
export function guide(anchor: string): string {
  return `${GUIDE_URL}#${anchor}`
}

/**
 * The numbered section of each unnumbered heading the codemod links to, for
 * short labels. `guide-anchors.test.ts` checks it against the guide.
 */
export const GUIDE_SUBSECTIONS: Readonly<Record<string, number>> = {
  'panda-spec-files': 2,
  'regenerate-with---clean': 2,
  'styled-system-type-changes': 2,
  'color-modes-use-class-names': 4,
  fonts: 4,
  'the-panda-factory-is-styled-cerberus-comes-from-react': 4,
  'text-is-deprecated': 4,
  types: 5,
  dialog: 6,
  table: 6,
  menu: 6,
  tabs: 6,
  clipboard: 6,
  carousel: 6,
  field: 6,
  pagination: 6,
  slider: 6,
  tooltip: 6,
  'variant-props-on-parts': 6,
  'children-are-part-overrides': 6,
  'parts-need-their-root': 6,
  'the-d-style-prop': 6,
  'the-cssgendone-hook': 6,
}

/** A short label for a guide link: `§5`, or the anchor (`checklist`). */
export function guideSection(url: string): string {
  const anchor = url.split('#')[1] ?? ''
  const number = /^(\d+)-/.exec(anchor)?.[1] ?? GUIDE_SUBSECTIONS[anchor]
  return number ? `§${number}` : anchor
}
