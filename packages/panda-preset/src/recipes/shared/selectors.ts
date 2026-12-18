/**
 * Internal selector helpers for recipes. Not part of the public API.
 * @module
 */

/**
 * A nested selector for the icon of a part, for use in a slot's or root's
 * styles.
 *
 * An abstraction often renders a part with `asChild` around an icon, so the
 * `<svg>` itself carries the `data-part`. A user can also pass the part with
 * an icon inside it, so the part wraps the `<svg>`. A plain
 * `[data-part=x] > svg` rule only reaches the second form. This selector
 * reaches both.
 *
 * @param part - The `data-part` value, such as `item-indicator`.
 * @example
 * ```ts
 * root: {
 *   [partIcon('item-indicator')]: { h: '6', w: '6' },
 * }
 * ```
 */
export function partIcon<const P extends string>(
  part: P,
): `& :is(svg[data-part=${P}], [data-part=${P}] > svg)` {
  return `& :is(svg[data-part=${part}], [data-part=${part}] > svg)`
}
