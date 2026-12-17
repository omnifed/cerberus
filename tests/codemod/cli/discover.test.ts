import {
  SKIPPED_DIRECTORIES,
  discoverFiles,
  discoverMdxFiles,
  findGitRoot,
  isSourceFile,
} from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

let dir: string
const write = (file: string, content = '') => {
  const full = path.join(dir, file)
  mkdirSync(path.dirname(full), { recursive: true })
  writeFileSync(full, content)
}
const found = (paths = ['.'], cwd = dir) =>
  discoverFiles(paths, cwd).map((f) =>
    path.relative(dir, f).split(path.sep).join('/'),
  )

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'codemod-discover-'))
  mkdirSync(path.join(dir, '.git'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('discoverFiles', () => {
  test('finds JS, TS, CSS, SCSS and HTML, but not declaration files', () => {
    for (const file of [
      'a.ts',
      'b.tsx',
      'c.js',
      'd.jsx',
      'e.mjs',
      'f.cts',
      'g.css',
      'h.scss',
      'i.html',
      'j.d.ts',
      'k.md',
      'l.json',
    ]) {
      write(`src/${file}`)
    }
    expect(found()).toEqual([
      'src/a.ts',
      'src/b.tsx',
      'src/c.js',
      'src/d.jsx',
      'src/e.mjs',
      'src/f.cts',
      'src/g.css',
      'src/h.scss',
      'src/i.html',
    ])
  })

  test('always skips the build and dependency folders', () => {
    for (const skipped of SKIPPED_DIRECTORIES) write(`app/${skipped}/x.ts`)
    write('app/page.tsx')
    expect(found()).toEqual(['app/page.tsx'])
    expect([...SKIPPED_DIRECTORIES].sort()).toEqual(
      [
        '.git',
        '.next',
        'build',
        'dist',
        'node_modules',
        'styled-system',
      ].sort(),
    )
  })

  test('follows .gitignore files, nested ones and ones above the start folder', () => {
    write('.gitignore', 'generated/\n*.gen.ts\n')
    write('app/.gitignore', 'local.tsx\n')
    write('app/page.tsx')
    write('app/local.tsx')
    write('app/x.gen.ts')
    write('app/generated/y.ts')
    write('other/local.tsx')
    expect(found()).toEqual(['app/page.tsx', 'other/local.tsx'])
    expect(found(['app'])).toEqual(['app/page.tsx'])
    write('app/deep/er/x.gen.ts')
    write('app/deep/er/kept.ts')
    expect(found(['app/deep/er'])).toEqual(['app/deep/er/kept.ts'])
  })

  test('keeps a file named directly, even when git ignores it', () => {
    write('.gitignore', 'ignored.tsx\n')
    write('ignored.tsx')
    write('notes.md')
    expect(found(['ignored.tsx', 'notes.md', '.'])).toEqual(['ignored.tsx'])
  })

  test('discoverMdxFiles finds MDX the same way, and only MDX', () => {
    write('.gitignore', 'drafts/\n')
    write('docs/a.mdx')
    write('docs/b.tsx')
    write('drafts/c.mdx')
    write('node_modules/pkg/d.mdx')
    const mdx = (paths: string[]) =>
      discoverMdxFiles(paths, dir).map((f) =>
        path.relative(dir, f).split(path.sep).join('/'),
      )
    expect(mdx(['.'])).toEqual(['docs/a.mdx'])
    expect(mdx(['drafts/c.mdx', 'docs/b.tsx'])).toEqual(['drafts/c.mdx'])
  })

  test('works outside a git repository', () => {
    rmSync(path.join(dir, '.git'), { recursive: true })
    write('.gitignore', 'a.ts\n')
    write('src/a.ts')
    // No repository, so no .gitignore above the start folder applies
    expect(found(['src'])).toEqual(['src/a.ts'])
  })

  test('fails on a missing path', () => {
    expect(() => found(['nope'])).toThrow('No such file or folder: nope')
  })
})

describe('isSourceFile and findGitRoot', () => {
  test('isSourceFile', () => {
    expect(isSourceFile('a.tsx')).toBe(true)
    expect(isSourceFile('a.d.mts')).toBe(false)
    expect(isSourceFile('a.png')).toBe(false)
  })

  test('findGitRoot walks up to the folder with .git', () => {
    write('a/b/c.ts')
    expect(findGitRoot(path.join(dir, 'a/b'))).toBe(dir)
    expect(findGitRoot(path.parse(dir).root)).toBe(null)
  })
})
