import { describe, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { builtinModules } from 'node:module'
import path from 'node:path'
import {
  appFiles,
  DESIGN_SYSTEMS,
  PACKED,
} from 'scripts/src/packed-codegen/index.mjs'
import { presetNames } from '../panda-preset/preset-names'

const REPO = path.resolve(import.meta.dir, '../..')
const BUILTINS = new Set([
  ...builtinModules,
  ...builtinModules.map((m) => `node:${m}`),
])

const tarballs = Object.fromEntries(PACKED.map((pkg) => [pkg, `/t/${pkg}.tgz`]))

// The full check packs the packages and installs them from the registry, so it
// runs as its own CI job (`pnpm test:packed`). These tests keep its app honest
// and check the built design system presets that the root `prepare` writes.
describe('packed-codegen app', () => {
  for (const pm of ['npm', 'pnpm'] as const) {
    for (const designSystem of Object.keys(DESIGN_SYSTEMS)) {
      test(`${pm} / ${designSystem} installs only what the docs say`, () => {
        const files = appFiles({ pm, designSystem, tarballs, panda: '^2.7.0' })
        const pkg = JSON.parse(files['package.json'])
        const installed = [
          ...Object.keys(pkg.dependencies),
          ...Object.keys(pkg.devDependencies),
        ].sort()
        expect(installed).toEqual(
          [
            '@pandacss/dev',
            // Only to type-check the app
            '@types/react',
            'react',
            'react-dom',
            'typescript',
            ...DESIGN_SYSTEMS[
              designSystem as keyof typeof DESIGN_SYSTEMS
            ].install.map((name) => `@cerberus-design/${name}`),
          ].sort(),
        )
        expect(files['panda.config.ts']).toContain(
          `designSystem: '${DESIGN_SYSTEMS[designSystem as keyof typeof DESIGN_SYSTEMS].name}'`,
        )
        // Every Cerberus package comes from the packed tarballs, never npm
        const overrides =
          pm === 'npm' ? pkg.overrides : files['pnpm-workspace.yaml']
        for (const name of PACKED) {
          expect(JSON.stringify(overrides)).toContain(`/t/${name}.tgz`)
        }
      })
    }
  }
})

describe('built design system presets (#2935)', () => {
  for (const pkg of ['react', 'data-grid']) {
    const file = path.join(REPO, 'packages', pkg, 'dist/panda/preset.mjs')

    test(`@cerberus-design/${pkg} preset.mjs imports nothing an app must install`, async () => {
      expect(existsSync(file)).toBe(true)
      const code = await readFile(file, 'utf8')
      const specifiers = [
        ...code.matchAll(
          /^\s*(?:import|export)\b[^;'"]*?from\s*['"]([^'"]+)['"]/gm,
        ),
        ...code.matchAll(/^\s*import\s*['"]([^'"]+)['"]/gm),
        ...code.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g),
      ].map((match) => match[1])
      expect(specifiers.filter((id) => !BUILTINS.has(id))).toEqual([])
    })

    test(`@cerberus-design/${pkg} preset.mjs names no preset as a string`, async () => {
      const { default: preset } = await import(file)
      expect(presetNames(preset)).toEqual([])
    })
  }
})
