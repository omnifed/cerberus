/**
 * Shared library build for the published packages (react, data-grid, signals).
 *
 * Emits one output file per source module (like Rollup's `preserveModules`)
 * in both ESM (`.js`) and CJS (`.cjs`), then emits `.d.ts` declarations with
 * tsc (`tsconfig.build.json` in the package) and mirrors them to `.d.cts`.
 *
 * Each package has a small `build.ts` that calls `buildLibrary()`.
 *
 * `styled-system` is not shipped: the app generates its own, and the JS keeps
 * it as a bare external. The declarations must name it the same way, so tsc
 * sees `styled-system/` as its own package (see `markStyledSystemPackage`).
 */
import { $, Glob, type BunPlugin } from 'bun'
import { existsSync, statSync } from 'node:fs'
import { copyFile, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

export interface BuildLibraryOptions {
  /** Package directory (use `import.meta.dir`). */
  root: string
  /** Bare package names that stay external, along with their subpaths. */
  externalPackages: string[]
  /**
   * Add explicit extensions to relative specifiers in declaration files
   * (`.js` in `.d.ts`, `.cjs` in `.d.cts`) for `node16`/`nodenext` consumers.
   */
  explicitDeclarationExtensions?: boolean
  /** Entries in `dist` to keep between builds (e.g. `panda`). */
  preserve?: string[]
  /** Runtime the output targets. Default `browser`; a CLI uses `node`. */
  target?: 'browser' | 'node'
  /** Module formats to emit. Default both; an ESM-only package passes `['esm']`. */
  formats?: Array<'esm' | 'cjs'>
}

const SOURCE_EXTENSIONS = ['.tsx', '.ts', '.jsx', '.js']
/** A `'use client'` statement on its own line, wherever Bun put it. */
const DIRECTIVE_LINE_RE = /^[ \t]*(['"])use client\1;?[ \t]*(?:\r?\n|$)/gm

/**
 * Whether a module starts with the `'use client'` directive, after any
 * whitespace and comments. A linear scan rather than one regex: a regex that
 * skips repeated comments backtracks exponentially on input like `/*\*//*…`.
 */
export function hasUseClientDirective(source: string): boolean {
  let i = 0
  while (i < source.length) {
    if (/\s/.test(source[i])) {
      i++
    } else if (source.startsWith('//', i)) {
      const end = source.indexOf('\n', i)
      if (end === -1) return false
      i = end + 1
    } else if (source.startsWith('/*', i)) {
      const end = source.indexOf('*/', i + 2)
      if (end === -1) return false
      i = end + 2
    } else {
      break
    }
  }
  return /^(['"])use client\1/.test(source.slice(i, i + 12))
}

/**
 * Bun keeps a source `'use client'` but can emit it after the hoisted imports,
 * where it is a no-op string. Remove every copy, then put it back as the first
 * line when the source module is a client module.
 */
export function placeUseClientDirective(
  output: string,
  isClient: boolean,
): string {
  const stripped = output.replace(DIRECTIVE_LINE_RE, '')
  return isClient ? `'use client';\n${stripped}` : stripped
}

/** Problems in a built file that would break consumers. Empty when it's fine. */
export function findOutputProblems(
  output: string,
  isClient: boolean,
): string[] {
  const problems: string[] = []
  if (/jsx-dev-runtime|\bjsxDEV\b/.test(output)) {
    problems.push('uses the development JSX runtime (react/jsx-dev-runtime)')
  }
  const directives = output.match(DIRECTIVE_LINE_RE)?.length ?? 0
  if (isClient && !hasUseClientDirective(output)) {
    problems.push(`'use client' is not the first statement`)
  }
  if (isClient ? directives > 1 : directives > 0) {
    problems.push(
      isClient
        ? `has more than one 'use client'`
        : `has 'use client' but its source does not`,
    )
  }
  return problems
}

/** Specifiers in a declaration file: `from 'x'`, `import('x')`, `import 'x'`. */
const DECLARATION_SPECIFIER_RE =
  /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])([^'"]+)\1/g

/**
 * Problems in an emitted declaration file that would break consumers: a
 * relative specifier that leaves `dist` (`../../../styled-system/jsx`) names a
 * file that isn't published, so the type it imports is `any` in an app.
 * Empty when it's fine.
 */
export function findDeclarationProblems(
  source: string,
  file: string,
  outDir: string,
): string[] {
  const problems = new Set<string>()
  for (const [, , specifier] of source.matchAll(DECLARATION_SPECIFIER_RE)) {
    if (!specifier.startsWith('.')) continue
    const target = path.relative(
      outDir,
      path.resolve(path.dirname(file), specifier),
    )
    if (target.startsWith('..') || path.isAbsolute(target)) {
      const bare = /(?:^|\/)(styled-system\/.*)$/.exec(specifier)?.[1]
      problems.add(
        bare
          ? `imports '${specifier}', which isn't published: it must be the bare '${bare}'`
          : `imports '${specifier}', which is outside dist`,
      )
    }
  }
  return [...problems]
}

/**
 * Give the package's generated `styled-system/` its own `package.json`.
 *
 * When tsc writes an inferred type that comes from `styled-system` (the
 * `api.ts` objects), it picks a relative path for a file inside the same
 * package and a `paths` specifier for a file in another package. The marker
 * puts `styled-system/` in another package, so the declarations import the
 * bare `styled-system/*`, which resolves to the app's own styled-system.
 * Panda's `codegen --clean` removes it, so the build writes it every time.
 * `"type": "module"` keeps Node and Bun reading the generated `.js` as ESM.
 */
export async function markStyledSystemPackage(root: string) {
  const dir = path.join(root, 'styled-system')
  if (!existsSync(dir)) return false
  const marker = {
    name: 'styled-system',
    private: true,
    type: 'module',
  }
  await writeFile(
    path.join(dir, 'package.json'),
    `${JSON.stringify(marker, null, 2)}\n`,
  )
  return true
}

/** Resolve a relative specifier to the source file it points at. */
function resolveSource(fromDir: string, specifier: string): string | null {
  const base = path.resolve(fromDir, specifier)
  if (existsSync(base) && statSync(base).isFile()) return base
  for (const ext of SOURCE_EXTENSIONS) {
    if (existsSync(base + ext)) return base + ext
  }
  for (const ext of SOURCE_EXTENSIONS) {
    const index = path.join(base, `index${ext}`)
    if (existsSync(index)) return index
  }
  return null
}

/**
 * Keep every module as its own output file: relative imports become
 * externals pointing at the sibling output file with the right extension.
 */
function preserveModules(
  ext: '.js' | '.cjs',
  isExternalPackage: (id: string) => boolean,
): BunPlugin {
  return {
    name: 'preserve-modules',
    setup(build) {
      build.onResolve({ filter: /.*/ }, (args) => {
        if (
          args.kind === 'entry-point-build' ||
          args.kind === 'entry-point-run'
        ) {
          return undefined
        }
        if (isExternalPackage(args.path)) {
          return { path: args.path, external: true }
        }
        if (!args.path.startsWith('.')) return undefined

        const importerDir = path.dirname(args.importer)
        const target = resolveSource(importerDir, args.path)
        if (!target) return undefined

        let rel = path
          .relative(importerDir, target)
          .replace(/\.(tsx?|jsx?)$/, ext)
          .split(path.sep)
          .join('/')
        if (!rel.startsWith('.')) rel = `./${rel}`
        return { path: rel, external: true }
      })
    },
  }
}

/**
 * Add an explicit extension to the relative specifiers of a declaration file
 * (`from './core'`, `import('./x')`). A specifier that names a directory gets
 * `/index<ext>`; a specifier with no matching `.d.ts` file is left as it is.
 */
function withExplicitExtensions(
  source: string,
  file: string,
  extension: '.js' | '.cjs',
) {
  return source.replace(
    /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}\/[^'"]*)\2/g,
    (match, prefix: string, quote: string, specifier: string) => {
      const target = path.resolve(path.dirname(file), specifier)
      if (existsSync(`${target}.d.ts`)) {
        return `${prefix}${quote}${specifier}${extension}${quote}`
      }
      if (existsSync(path.join(target, 'index.d.ts'))) {
        return `${prefix}${quote}${specifier}/index${extension}${quote}`
      }
      return match
    },
  )
}

export async function buildLibrary(options: BuildLibraryOptions) {
  const {
    root,
    externalPackages,
    preserve = [],
    target = 'browser',
    formats: wantedFormats = ['esm', 'cjs'],
  } = options
  const SRC = path.join(root, 'src')
  const OUT = path.join(root, 'dist')

  const isExternalPackage = (id: string) =>
    id === 'react/jsx-runtime' ||
    id.startsWith('styled-system') ||
    externalPackages.some((dep) => id === dep || id.startsWith(`${dep}/`))

  // Output path without its extension, relative to dist (`components/x/y`),
  // to whether its source module starts with 'use client'.
  const clientModules = new Map<string, boolean>()
  const moduleKey = (file: string, dir: string) =>
    path
      .relative(dir, file)
      .replace(/\.(tsx?|jsx?|cjs)$/, '')
      .split(path.sep)
      .join('/')

  // The source decides: a module is a client module when its source starts
  // with 'use client', so server-safe factories, types and stores stay
  // importable from Server Components.
  async function applyDirectives(files: string[]) {
    const problems: string[] = []
    await Promise.all(
      files.map(async (file) => {
        const isClient = clientModules.get(moduleKey(file, OUT)) ?? false
        const content = await readFile(file, 'utf8')
        const next = placeUseClientDirective(content, isClient)
        if (next !== content) await writeFile(file, next)
        for (const problem of findOutputProblems(next, isClient)) {
          problems.push(`${path.relative(root, file)}: ${problem}`)
        }
      }),
    )
    if (problems.length) {
      throw new Error(
        `Library build output is invalid:\n${problems.join('\n')}`,
      )
    }
  }

  async function buildJs() {
    const entrypoints = Array.from(
      new Glob('**/*.{ts,tsx}').scanSync({ cwd: SRC, absolute: true }),
    ).filter((f) => !/\.(d|test|spec|stories)\.tsx?$/.test(f))

    await Promise.all(
      entrypoints.map(async (file) => {
        const source = await readFile(file, 'utf8')
        clientModules.set(moduleKey(file, SRC), hasUseClientDirective(source))
      }),
    )

    const formats = (
      [
        { format: 'esm', ext: '.js' },
        { format: 'cjs', ext: '.cjs' },
      ] as const
    ).filter(({ format }) => wantedFormats.includes(format))

    const outputs: string[] = []
    for (const { format, ext } of formats) {
      const result = await Bun.build({
        entrypoints,
        root: SRC,
        outdir: OUT,
        format,
        target,
        minify: false,
        splitting: false,
        sourcemap: 'none',
        // Published code must use react/jsx-runtime: in production builds
        // react/jsx-dev-runtime exports jsxDEV as undefined.
        jsx: { runtime: 'automatic', development: false },
        naming: `[dir]/[name]${ext}`,
        plugins: [preserveModules(ext, isExternalPackage)],
      })
      if (!result.success) {
        for (const log of result.logs) console.error(log)
        throw new Error(`Bun.build (${format}) failed`)
      }
      outputs.push(...result.outputs.map((o) => o.path))
    }
    await applyDirectives(outputs)
    return { modules: entrypoints.length, files: outputs.length }
  }

  async function buildTypes() {
    await markStyledSystemPackage(root)
    await $`tsc --project tsconfig.build.json`.cwd(root)
    const decls = Array.from(
      new Glob('**/*.d.ts').scanSync({ cwd: OUT, absolute: true }),
    )
    const problems: string[] = []
    await Promise.all(
      decls.map(async (file) => {
        const source = await readFile(file, 'utf8')
        for (const problem of findDeclarationProblems(source, file, OUT)) {
          problems.push(`${path.relative(root, file)}: ${problem}`)
        }
      }),
    )
    if (problems.length) {
      throw new Error(
        `Library declarations are invalid:\n${problems.sort().join('\n')}`,
      )
    }
    await Promise.all(
      decls.map(async (file) => {
        const cts = file.replace(/\.d\.ts$/, '.d.cts')
        const withCjs = wantedFormats.includes('cjs')
        if (!options.explicitDeclarationExtensions) {
          return withCjs ? copyFile(file, cts) : undefined
        }
        const source = await readFile(file, 'utf8')
        await writeFile(file, withExplicitExtensions(source, file, '.js'))
        if (withCjs) {
          await writeFile(cts, withExplicitExtensions(source, file, '.cjs'))
        }
      }),
    )
    return decls.length
  }

  const start = performance.now()
  if (existsSync(OUT)) {
    for (const entry of new Glob('*').scanSync({
      cwd: OUT,
      onlyFiles: false,
    })) {
      if (!preserve.includes(entry)) {
        await rm(path.join(OUT, entry), { recursive: true, force: true })
      }
    }
  }

  const [js, decls] = await Promise.all([buildJs(), buildTypes()])
  const seconds = ((performance.now() - start) / 1000).toFixed(1)
  console.log(
    `Built ${js.modules} modules -> ${js.files} JS files, ${decls} declaration files in ${seconds}s`,
  )
}
