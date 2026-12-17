/** Small numeric helpers shared by the art and the screens. */

export const clamp = (value: number, min = 0, max = 1): number =>
  Math.max(min, Math.min(max, value))

export const easeOut = (k: number): number => 1 - Math.pow(1 - clamp(k), 3)

export const easeInOut = (k: number): number => {
  const x = clamp(k)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

/** Overshoots a little past 1, then settles. */
export const easeOutBack = (k: number): number => {
  const x = clamp(k)
  const c1 = 1.25
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
}

/** A seeded generator of numbers in [0, 1): the same seed, the same series. */
export function rng(seed: number): () => number {
  let state = seed % 2147483647 || 1
  return () => ((state = (state * 16807) % 2147483647) - 1) / 2147483646
}

/** A normally distributed number from a uniform generator (Box–Muller). */
export function gauss(random: () => number): number {
  let u = 0
  let v = 0
  while (!u) u = random()
  while (!v) v = random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}
