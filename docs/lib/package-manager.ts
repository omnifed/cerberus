export const PACKAGE_MANAGERS = ['pnpm', 'deno', 'bun', 'npm'] as const

export type PackageManager = (typeof PACKAGE_MANAGERS)[number]

/**
 * Writes npm commands, one on each line, for another package manager:
 * `npm install -D x` is `pnpm add -D x` and `deno add -D npm:x`.
 */
export function commandFor(npm: string, manager: PackageManager): string {
  return npm
    .split('\n')
    .map((line) => lineFor(line.trim(), manager))
    .join('\n')
}

/** A flag, or an alias that already says `npm:`, stays as it is. */
const isPackage = (word: string) => !/^-|@npm:/.test(word)

function lineFor(line: string, manager: PackageManager): string {
  if (manager === 'npm') return line
  const [program, ...words] = line.split(' ')

  // JSR packages: `npx jsr add @scope/name`
  if (program === 'npx' && words[0] === 'jsr') {
    const packages = words.slice(2)
    if (manager === 'bun') return `bunx jsr add ${packages.join(' ')}`
    return `${manager} add ${packages.map((name) => `jsr:${name}`).join(' ')}`
  }

  // A tool the app has installed
  if (program === 'npx' && words[0] === 'panda') {
    const args = words.slice(1).join(' ')
    if (manager === 'pnpm') return `pnpm panda ${args}`
    if (manager === 'bun') return `bunx panda ${args}`
    return `deno run -A npm:@pandacss/dev ${args}`
  }

  // A tool to download
  if (program === 'npx') {
    const command = words.join(' ')
    if (manager === 'pnpm') return `pnpm dlx ${command}`
    if (manager === 'bun') return `bunx ${command}`
    return `deno run -A npm:${command}`
  }

  if (program === 'npm' && words[0] === 'install') {
    const args = words.slice(1)
    if (manager !== 'deno') return `${manager} add ${args.join(' ')}`
    return `deno add ${args
      .map((word) => (isPackage(word) ? `npm:${word}` : word))
      .join(' ')}`
  }

  return manager === 'deno' && words[0] === 'run'
    ? `deno task ${words.slice(1).join(' ')}`
    : `${manager} ${words.join(' ')}`
}
