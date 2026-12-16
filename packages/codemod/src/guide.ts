/** The v2 migration guide on the docs site. */
export const GUIDE_URL =
  'https://cerberus.digitalu.design/docs/get-started/migrating-to-v2'

/** A link to one section of the migration guide. */
export function guide(anchor: string): string {
  return `${GUIDE_URL}#${anchor}`
}
