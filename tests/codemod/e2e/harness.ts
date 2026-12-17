/**
 * The end-to-end harness: the `docs/examples` of the `v1.9.0` tag, written to
 * a temporary folder laid out like the v1 docs app, migrated by the real CLI
 * (`main`) and type-checked against the current v2 packages.
 *
 * The type-check reuses the tests workspace: its `node_modules` (linked into
 * the folder) resolves `@cerberus-design/*` to the workspace sources, and
 * `styled-system/*` points at its `styled-system`, which `pnpm codegen:panda`
 * generates the v2 way (`designSystem: '@cerberus-design/data-grid'`).
 */
import { main, type CodemodReport } from '@cerberus-design/codemod'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { V1_TAG } from '../utils/v1-snapshot'

export const REPO = path.resolve(import.meta.dir, '../../..')
const TESTS = path.join(REPO, 'tests')
const EXAMPLES = 'docs/examples'
/**
 * The v1 docs app's Panda config, at the app root. The run covers only
 * `examples`, so it stays v1: `createCerberusConfig` with no `jsxFactory`,
 * which v2 sets to `styled`.
 */
const PANDA_CONFIG = 'docs/panda.config.ts'
/** The report the CLI writes, relative to the app. */
export const REPORT = 'cerberus-v2-report.json'

/**
 * The v2 docs' own helpers that the examples import with `@/components/…`.
 * They aren't part of the migration: the v1 ones are already v2 here.
 */
const SUPPORT_FILES = [
  'docs/components/decorative-box.tsx',
  'docs/components/icons/paw.tsx',
]

/**
 * Modules from the v1 docs app that the tests workspace doesn't install. They
 * aren't Cerberus, so loose types are enough.
 */
const AMBIENT = `/// <reference types="bun" />
declare module 'next/link' {
  const Link: import('react').ComponentType<any>
  export default Link
}
declare module 'next/image' {
  const Image: import('react').ComponentType<any>
  export default Image
}
declare module 'next/dynamic' {
  export default function dynamic<P = {}>(
    load: () => Promise<any>,
    options?: any,
  ): import('react').ComponentType<P>
}
`

/** The v1 docs `tsconfig.json`, pointed at the v2 `styled-system`. */
const TSCONFIG = {
  compilerOptions: {
    lib: ['dom', 'dom.iterable', 'esnext'],
    target: 'ES2022',
    module: 'esnext',
    moduleResolution: 'bundler',
    jsx: 'react-jsx',
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    esModuleInterop: true,
    resolveJsonModule: true,
    isolatedModules: true,
    types: [],
    paths: {
      '@/styled-system/*': [path.join(TESTS, 'styled-system/*')],
      'styled-system/*': [path.join(TESTS, 'styled-system/*')],
      '@/*': ['./*'],
    },
  },
  include: ['env.d.ts', 'components/**/*', 'examples/**/*'],
}

/** Writes the tag's examples to a new app folder and returns its path. */
export function createApp(): string {
  // The real path, so tsc's file names are relative to it (macOS: /private/tmp)
  const app = realpathSync(
    mkdtempSync(path.join(tmpdir(), 'cerberus-codemod-e2e-')),
  )
  const archive = execFileSync('git', ['archive', V1_TAG, EXAMPLES], {
    cwd: REPO,
    maxBuffer: 64 * 1024 * 1024,
  })
  // `docs/examples/…` → `examples/…`, as in the v1 docs app
  execFileSync('tar', ['-x', '--strip-components=1', '-C', app], {
    input: archive,
  })
  for (const file of SUPPORT_FILES) {
    const to = path.join(app, path.relative('docs', file))
    mkdirSync(path.dirname(to), { recursive: true })
    copyFileSync(path.join(REPO, file), to)
  }
  writeFileSync(
    path.join(app, 'panda.config.ts'),
    execFileSync('git', ['show', `${V1_TAG}:${PANDA_CONFIG}`], { cwd: REPO }),
  )
  symlinkSync(path.join(TESTS, 'node_modules'), path.join(app, 'node_modules'))
  // The v1 docs asked for `workspace:*`; an app asks for the release
  writeFileSync(
    path.join(app, 'package.json'),
    `${JSON.stringify(
      {
        private: true,
        dependencies: { '@cerberus-design/react': V1_TAG.slice(1) },
      },
      null,
      2,
    )}\n`,
  )
  writeFileSync(path.join(app, 'env.d.ts'), AMBIENT)
  writeFileSync(
    path.join(app, 'tsconfig.json'),
    `${JSON.stringify(TSCONFIG, null, 2)}\n`,
  )
  return app
}

/** Every file under `examples/`, relative to the app, sorted. */
export function exampleFiles(app: string): string[] {
  return readdirSync(path.join(app, 'examples'), {
    recursive: true,
    withFileTypes: true,
  })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path
        .relative(app, path.join(entry.parentPath, entry.name))
        .split(path.sep)
        .join('/'),
    )
    .sort()
}

/** Every example's contents, by path. */
export function snapshot(app: string): Map<string, string> {
  return new Map(
    exampleFiles(app).map((file) => [
      file,
      readFileSync(path.join(app, file), 'utf8'),
    ]),
  )
}

export interface CliRun {
  code: number
  stdout: string
  stderr: string
  report: CodemodReport
}

/** `cerberus-codemod v2 examples --plain --report …` in the app, in-process. */
export async function runCodemod(app: string): Promise<CliRun> {
  let stdout = ''
  let stderr = ''
  const code = await main(['v2', 'examples', '--plain', '--report', REPORT], {
    cwd: app,
    env: {},
    isTTY: false,
    stdout: (text) => (stdout += `${text}\n`),
    stderr: (text) => (stderr += `${text}\n`),
  })
  const report: CodemodReport = JSON.parse(
    readFileSync(path.join(app, REPORT), 'utf8'),
  )
  return { code, stdout, stderr, report }
}

export interface TypeError {
  /** Relative to the app, with `/` separators. */
  file: string
  line: number
  /** `TS2322` */
  code: string
  /** The whole message, continuation lines included. */
  message: string
}

/** Runs `tsc` on the app and returns its errors. */
export function typeCheck(app: string): TypeError[] {
  const result = spawnSync(
    path.join(REPO, 'node_modules/.bin/tsc'),
    ['-p', app, '--pretty', 'false'],
    { cwd: app, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  )
  const errors: TypeError[] = []
  for (const text of result.stdout.split('\n')) {
    const match = /^(.+?)\((\d+),\d+\): error (TS\d+): (.*)$/.exec(text)
    if (match) {
      errors.push({
        file: path
          .relative(app, path.resolve(app, match[1]))
          .split(path.sep)
          .join('/'),
        line: Number(match[2]),
        code: match[3],
        message: match[4],
      })
    } else if (text.trim() && errors.length) {
      errors[errors.length - 1].message += `\n${text.trim()}`
    } else if (text.trim()) {
      throw new Error(`Unexpected tsc output: ${text}`)
    }
  }
  if (result.status !== 0 && errors.length === 0) {
    throw new Error(`tsc failed: ${result.stderr || result.stdout}`)
  }
  return errors
}
