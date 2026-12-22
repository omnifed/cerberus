/**
 * Packed install smoke test: does a new app run `panda codegen` with only what
 * the docs tell it to install?
 *
 * Packs @cerberus-design/react, signals and data-grid as they would be
 * published, then for each package manager (npm's hoisted layout, pnpm's
 * strict one) and each design system makes a throwaway app outside the repo
 * with only the packed tarballs, react, react-dom and @pandacss/dev. It runs
 * `panda codegen` and `panda cssgen` there, checks the output, and type-checks
 * the app with and without `strict`: a published `.d.ts` can be wrong where the
 * workspace's own sources are right (`Tag` and `Spinner` in 2.0.0).
 *
 * Usage (from the repo root):
 *   bun scripts/src/packed-codegen/index.mjs [--skip-build] [--pm npm,pnpm]
 *     [--design-system react,data-grid] [--keep]
 *
 * --skip-build packs what is already built (`pnpm build` in each package).
 * --keep leaves the temp folder for inspection.
 */
import { $ } from 'bun'
import { existsSync } from 'node:fs'
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { parse } from 'yaml'

const repoRoot = resolve(import.meta.dir, '../../..')

/** Packages to pack, in build order. */
export const PACKED = ['react', 'signals', 'data-grid']

/** The design systems an app can name, and what it installs for each. */
export const DESIGN_SYSTEMS = {
  react: { name: '@cerberus-design/react', install: ['react'] },
  'data-grid': {
    name: '@cerberus-design/data-grid',
    install: ['react', 'signals', 'data-grid'],
  },
}

const catalogs = async () =>
  parse(await readFile(join(repoRoot, 'pnpm-workspace.yaml'), 'utf8')).catalogs

/** The @pandacss/dev range the docs tell an app to install. */
export async function pandaRange() {
  return (await catalogs())?.pandacss?.['@pandacss/dev'] ?? '^2'
}

/** The workspace's TypeScript. */
async function typescriptRange() {
  return (
    Object.values((await catalogs()) ?? {}).find((c) => c.typescript)
      ?.typescript ?? 'latest'
  )
}

/**
 * The app's files: package.json, panda.config.ts and one component file
 * (and pnpm-workspace.yaml for pnpm), by path.
 * @returns {Record<string, string>}
 */
export function appFiles({
  pm,
  designSystem,
  tarballs,
  panda,
  typescript = 'latest',
}) {
  const own = Object.fromEntries(
    DESIGN_SYSTEMS[designSystem].install.map((pkg) => [
      `@cerberus-design/${pkg}`,
      `file:${tarballs[pkg]}`,
    ]),
  )
  // data-grid depends on react and signals by version: point them at the
  // packed tarballs, not at what is on npm.
  const overrides = Object.fromEntries(
    PACKED.map((pkg) => [`@cerberus-design/${pkg}`, `file:${tarballs[pkg]}`]),
  )
  const pkg = {
    name: `packed-codegen-${pm}-${designSystem}`,
    private: true,
    type: 'module',
    dependencies: { ...own, react: '^19', 'react-dom': '^19' },
    devDependencies: {
      '@pandacss/dev': panda,
      '@types/react': '^19',
      typescript,
    },
    ...(pm === 'npm' ? { overrides } : {}),
  }
  const files = {
    'package.json': JSON.stringify(pkg, null, 2) + '\n',
    'panda.config.ts': [
      "import { defineConfig } from '@pandacss/dev'",
      '',
      'export default defineConfig({',
      `  designSystem: '${DESIGN_SYSTEMS[designSystem].name}',`,
      "  include: ['./src/**/*.tsx'],",
      "  outdir: 'styled-system',",
      "  jsxFramework: 'react',",
      '})',
      '',
    ].join('\n'),
    'src/app.tsx': [
      "import { Button } from '@cerberus-design/react'",
      "import { css } from 'styled-system/css'",
      '',
      'export function App() {',
      "  return <Button className={css({ color: 'page.text.initial' })}>Hi</Button>",
      '}',
      '',
    ].join('\n'),
    'tsconfig.json': JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          lib: ['ES2022', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          moduleResolution: 'Bundler',
          jsx: 'react-jsx',
          strict: true,
          noEmit: true,
          skipLibCheck: true,
          types: [],
          paths: { 'styled-system/*': ['./styled-system/*'] },
        },
        include: ['src'],
      },
      null,
      2,
    ),
    // Every form of the components whose published types were once wrong, and
    // the errors that must stay errors (types that fell back to `any` pass
    // everything)
    'src/types.tsx': [
      "import { Button, Spinner, Tag, type SpinnerProps, type TagProps } from '@cerberus-design/react'",
      '',
      "const spinner: SpinnerProps = { size: '1em' }",
      "const palette: TagProps['palette'] = 'info'",
      '',
      'export const valid = [',
      '  <Spinner key="number" size={24} />,',
      '  <Spinner key="string" size="1em" aria-label="Loading" />,',
      '  <Spinner key="spread" {...spinner} />,',
      '  <Tag key="filled" palette="success" shape="pill" usage="outlined">a</Tag>,',
      '  <Tag key="variable" palette={palette}>a</Tag>,',
      '  <Tag key="gradient" gradient="charon-light" usage="outlined">a</Tag>,',
      '  <Tag key="closable" palette="danger" onClick={() => {}}>a</Tag>,',
      '  <Button key="button" size="sm" palette="danger">a</Button>,',
      ']',
      '',
      'export const invalid = [',
      '  // @ts-expect-error: not a palette',
      '  <Tag key="a" palette="nope">a</Tag>,',
      '  // @ts-expect-error: not a size',
      '  <Spinner key="b" size={{}} />,',
      '  // @ts-expect-error: not a Button size',
      '  <Button key="c" size="nope">a</Button>,',
      ']',
      '',
    ].join('\n'),
  }
  if (pm === 'pnpm') {
    // Overrides live in pnpm-workspace.yaml from pnpm 10. The packed tarballs
    // are new, so let them past minimumReleaseAge.
    files['pnpm-workspace.yaml'] = [
      'overrides:',
      ...Object.entries(overrides).map(
        ([name, spec]) => `  '${name}': '${spec}'`,
      ),
      'minimumReleaseAge: 0',
      // Carbon icons and @parcel/watcher have build scripts the app needn't run
      'strictDepBuilds: false',
      '',
    ].join('\n')
  }
  return files
}

async function run(cmd, cwd, label) {
  const result = await $`${{ raw: cmd }}`.cwd(cwd).nothrow().quiet()
  const out = `${result.stdout}${result.stderr}`
  if (result.exitCode !== 0) {
    throw new Error(
      `${label} failed (exit ${result.exitCode}):\n${out.trim().slice(-3000)}`,
    )
  }
  return out
}

async function pack(dest, skipBuild) {
  const tarballs = {}
  for (const pkg of PACKED) {
    const dir = join(repoRoot, 'packages', pkg)
    if (!skipBuild) {
      console.log(`• building @cerberus-design/${pkg}`)
      await run('pnpm build', dir, `build ${pkg}`)
    }
    const before = new Set(await readdir(dest))
    await run(`pnpm pack --pack-destination ${dest}`, dir, `pack ${pkg}`)
    const tarball = (await readdir(dest)).find((f) => !before.has(f))
    if (!tarball) throw new Error(`pack ${pkg} wrote no tarball`)
    tarballs[pkg] = join(dest, tarball)
    console.log(`• packed ${tarball}`)
  }
  return tarballs
}

const INSTALL = {
  // A cache of its own: a fresh install, and no write to ~/.npm
  npm: 'npm install --no-audit --no-fund --loglevel=error --cache ../npm-cache',
  pnpm: 'pnpm install',
}
const EXEC = { npm: 'npx --no-install', pnpm: 'pnpm exec' }

/** Installs the app and runs codegen and cssgen. Returns problems found. */
export async function checkApp(dir, pm) {
  await run(INSTALL[pm], dir, `${pm} install`)
  // The app must not have the Panda presets: the design system has to bring
  // them itself (npm would hoist them here if anything depended on them)
  for (const preset of ['preset-base', 'preset-panda']) {
    if (existsSync(join(dir, 'node_modules/@pandacss', preset))) {
      throw new Error(
        `@pandacss/${preset} is in the app's node_modules: the test proves nothing`,
      )
    }
  }
  await run(`${EXEC[pm]} panda codegen --clean`, dir, 'panda codegen')
  if (!existsSync(join(dir, 'styled-system/css/index.js'))) {
    throw new Error('panda codegen wrote no styled-system/css/index.js')
  }
  for (const strict of [true, false]) {
    await run(
      `${EXEC[pm]} tsc -p . --strict ${strict}`,
      dir,
      `tsc --strict ${strict}`,
    )
  }
  await run(
    `${EXEC[pm]} panda cssgen --outfile styles.css`,
    dir,
    'panda cssgen',
  )
  const css = await readFile(join(dir, 'styles.css'), 'utf8')
  const problems = []
  // The Cerberus theme (from the preset) and the app's own style must be there
  if (!css.includes('--cerberus-colors-page-text-initial')) {
    problems.push('styles.css has no Cerberus page.text.initial token')
  }
  if (!css.includes('.cerberus-c_page\\.text\\.initial')) {
    problems.push(
      "styles.css has no rule for the app's css({ color: 'page.text.initial' })",
    )
  }
  // createCerberusConfig drops Panda's own colors (the `clean-panda-colors`
  // hook matches @pandacss/preset-panda by name)
  if (css.includes('--cerberus-colors-amber-')) {
    problems.push(
      "styles.css has Panda's own colors: the preset-panda hook didn't match",
    )
  }
  return problems
}

async function main() {
  const { values } = parseArgs({
    options: {
      'skip-build': { type: 'boolean', default: false },
      keep: { type: 'boolean', default: false },
      pm: { type: 'string', default: 'npm,pnpm' },
      'design-system': { type: 'string', default: 'react,data-grid' },
    },
  })
  // Outside the repo, so nothing resolves from the workspace's node_modules
  const root = await mkdtemp(join(tmpdir(), 'cerberus-packed-codegen-'))
  const tarballDir = join(root, 'tarballs')
  await mkdir(tarballDir)
  console.log(`Working in ${root}`)

  let failed = 0
  try {
    const tarballs = await pack(tarballDir, values['skip-build'])
    const panda = await pandaRange()
    const typescript = await typescriptRange()
    for (const pm of values.pm.split(',')) {
      for (const designSystem of values['design-system'].split(',')) {
        const label = `${pm} / ${DESIGN_SYSTEMS[designSystem].name}`
        const dir = join(root, `${pm}-${designSystem}`)
        for (const [path, content] of Object.entries(
          appFiles({ pm, designSystem, tarballs, panda, typescript }),
        )) {
          await mkdir(join(dir, path, '..'), { recursive: true })
          await writeFile(join(dir, path), content)
        }
        try {
          const problems = await checkApp(dir, pm)
          if (problems.length) throw new Error(problems.join('\n'))
          console.log(`✅ ${label}`)
        } catch (error) {
          failed++
          console.error(`❌ ${label}\n${error.message}\n`)
        }
      }
    }
  } finally {
    if (values.keep) console.log(`Kept ${root}`)
    else await rm(root, { recursive: true, force: true })
  }
  if (failed) {
    console.error(`${failed} packed app(s) failed`)
    process.exit(1)
  }
}

if (import.meta.main) await main()
