/** The docs path of a `[[...slug]]` param: `get-started/faq`. */
export function getRoutePath(slug?: string | string[]): string {
  return typeof slug === 'string' ? slug : (slug?.join('/') ?? '')
}
