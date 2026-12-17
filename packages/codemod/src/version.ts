import { createRequire } from 'node:module'

/** The package version, read the same way from `src` and `dist`. */
export function packageVersion(): string {
  const require = createRequire(import.meta.url)
  return (require('../package.json') as { version: string }).version
}

/** The Cerberus version a codemod release migrates to: `2.1.0` → `v2.1`. */
export function targetVersion(version: string): string {
  const [major, minor] = version.split('.')
  return `v${major}.${minor ?? 0}`
}
