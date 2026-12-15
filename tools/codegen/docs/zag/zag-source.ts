import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

export interface ZagSource {
  /** e.g. `@zag-js/accordion` */
  packageName: string
  /** Installed version, which `@zag-js/docs` must match */
  version: string
  /** `dist/*.connect.mjs` source, if the package has one */
  connect: string | null
  /** `dist/*.machine.mjs` source, if the package has one */
  machine: string | null
}

/**
 * Reads `dist/<key><suffix>`, else the first `*<suffix>` file by name. Some packages
 * ship more than one machine (`@zag-js/toast` has `toast` and `toast-group`), and
 * `readdirSync` order depends on the filesystem (sorted on macOS, not on Linux), so
 * the file must never be picked by directory order.
 */
function readDistFile(
  distDir: string,
  key: string,
  suffix: string,
): string | null {
  if (!existsSync(distDir)) return null
  const files = readdirSync(distDir)
    .filter((f) => f.endsWith(suffix))
    .sort()
  const file = files.find((f) => f === `${key}${suffix}`) ?? files[0]
  return file ? readFileSync(join(distDir, file), 'utf-8') : null
}

/**
 * Whether Ark's component imports `@zag-js/<key>`. Some Ark components (Field,
 * Fieldset) are built in Ark alone, with no Zag machine to read.
 */
export function arkUsesZagMachine(key: string, arkEntry: string): boolean {
  const dir = dirname(arkEntry)
  if (!existsSync(dir)) return false
  const specifier = new RegExp(`["']@zag-js/${key}["'/]`)
  return readdirSync(dir)
    .filter((f) => /\.(?:m?js|d\.ts)$/.test(f))
    .some((f) => specifier.test(readFileSync(join(dir, f), 'utf-8')))
}

/**
 * Locates the Zag.js machine behind an Ark component. Zag is a dependency of Ark, not
 * of this package, so it is resolved from Ark's declaration file.
 */
export function loadZagSource(key: string, arkEntry: string): ZagSource | null {
  const packageName = `@zag-js/${key}`
  let pkgJson: string
  try {
    pkgJson = Bun.resolveSync(`${packageName}/package.json`, dirname(arkEntry))
  } catch {
    return null
  }
  const distDir = join(dirname(pkgJson), 'dist')
  return {
    packageName,
    version: (JSON.parse(readFileSync(pkgJson, 'utf-8')) as { version: string })
      .version,
    connect: readDistFile(distDir, key, '.connect.mjs'),
    machine: readDistFile(distDir, key, '.machine.mjs'),
  }
}
