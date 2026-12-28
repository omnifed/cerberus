/**
 * `v2/config`: the Panda config points at a design system instead of the
 * Cerberus preset (guide §2).
 *
 * - `presets: [createCerberusPreset()]` → `designSystem: '<package>'`
 * - the `panda.buildinfo.json` entry leaves `include`
 * - `jsxFactory: 'cerberus'` is removed (`createCerberusConfig` sets `styled`)
 * - `clean` is removed: Panda v2 dropped it for `panda codegen --clean`
 * - a `cssgen:done` hook that returns CSS is flagged, in the config or in a
 *   plugin's own file: Panda v2 calls it but ignores what it returns
 *
 * `designSystem` is the name the app installs the package under, read from
 * the nearest `package.json` through its catalog and `node_modules`: the
 * Data Grid when it's a dependency (it includes React), else React, keeping
 * an alias such as `@cerberus/data-grid`.
 */
import type { ASTPath } from 'jscodeshift'
import { guide } from '../../guide'
import {
  cerberusDependencies,
  designSystemName,
  type Dependency,
} from '../../packages'
import { findReferences, jsTransform, lineOf, removeStatement } from '../js'
import { cssgenHooks, CSSGEN_SECTION } from './cssgen-hook'

const PRESET_SOURCES = new Set([
  '@cerberus/panda-preset',
  '@jsr/cerberus__panda-preset',
])
const CONFIG_FACTORIES = new Set(['createCerberusConfig', 'defineConfig'])
const BUILD_INFO = /panda\.buildinfo\.json$/

/**
 * The `designSystem` for a project's dependencies (a `package.json`
 * dependency record, or the resolved list a run reads): the Data Grid when
 * it has it, else React, under the name it installs it as.
 */
export function designSystemFor(
  deps: Record<string, string> | readonly Dependency[],
): string {
  return designSystemName(cerberusDependencies(deps))
}

const keyName = (property: any): string | undefined =>
  property.key?.name ?? property.key?.value

const isProperty = (node: any) =>
  node.type === 'ObjectProperty' || node.type === 'Property'

export const config = jsTransform(
  {
    name: 'v2/config',
    title: 'Panda config',
    summary: 'createCerberusPreset() → designSystem',
    sections: ['fonts', CSSGEN_SECTION],
    description:
      "presets: [createCerberusPreset()] → designSystem, drops the buildinfo include, jsxFactory: 'cerberus' and clean",
  },
  ({ j, root, context }) => {
    let changed = false
    cssgenHooks({ j, root, context })

    // The local names the file imports the preset helpers under
    const locals = new Map<string, string>()
    const presetImports = root
      .find(j.ImportDeclaration)
      .filter((p: ASTPath<any>) => PRESET_SOURCES.has(p.node.source.value))
    presetImports.forEach((p: ASTPath<any>) => {
      for (const s of p.node.specifiers ?? []) {
        if (s.type === 'ImportSpecifier') {
          locals.set(s.local.name, s.imported.name)
        }
      }
    })
    root
      .find(j.ImportDeclaration, { source: { value: '@pandacss/dev' } })
      .forEach((p: ASTPath<any>) => {
        for (const s of p.node.specifiers ?? []) {
          if (s.type === 'ImportSpecifier') {
            locals.set(s.local.name, s.imported.name)
          }
        }
      })
    const presetLocal = [...locals].find(
      ([, imported]) => imported === 'createCerberusPreset',
    )?.[0]

    // Config objects: `createCerberusConfig({…})`, `defineConfig({…})`
    const configs = root
      .find(j.CallExpression)
      .filter((p: ASTPath<any>) => {
        const callee = p.node.callee
        return (
          callee.type === 'Identifier' &&
          CONFIG_FACTORIES.has(locals.get(callee.name) ?? '') &&
          p.node.arguments[0]?.type === 'ObjectExpression'
        )
      })
      .map((p: ASTPath<any>) => p.get('arguments', 0))

    configs.forEach((path: ASTPath<any>) => {
      const object = path.node
      const properties: any[] = object.properties
      const has = (name: string) =>
        properties.some((p) => isProperty(p) && keyName(p) === name)

      for (const property of [...properties]) {
        if (!isProperty(property)) continue
        const name = keyName(property)
        const value = property.value

        if (name === 'presets' && value.type === 'ArrayExpression') {
          const isPreset = (node: any) =>
            presetLocal !== undefined &&
            node?.type === 'CallExpression' &&
            node.callee.type === 'Identifier' &&
            node.callee.name === presetLocal
          const presets = value.elements.filter(isPreset)
          if (presets.length === 0) continue
          for (const preset of presets) {
            const options = preset.arguments[0]
            if (
              options &&
              !(
                options.type === 'ObjectExpression' &&
                options.properties.length === 0
              )
            ) {
              context.flag(
                lineOf(preset),
                'preset-options',
                'createCerberusPreset options were dropped: v2 has no preset options. Set the fonts with the --font-body and --font-mono variables.',
                guide('fonts'),
              )
            }
          }
          const designSystem = designSystemFor(context.cerberus())
          const replacement = j.objectProperty(
            j.identifier('designSystem'),
            j.stringLiteral(designSystem),
          )
          value.elements = value.elements.filter((e: any) => !isPreset(e))
          const index = properties.indexOf(property)
          const keep = value.elements.length > 0
          if (!has('designSystem')) {
            properties.splice(index, keep ? 0 : 1, replacement)
          } else if (!keep) {
            properties.splice(index, 1)
          }
          context.edit(
            lineOf(property),
            'presets: [createCerberusPreset()]',
            `designSystem: '${designSystem}'`,
          )
          changed = true
        }

        if (name === 'include' && value.type === 'ArrayExpression') {
          const kept = value.elements.filter(
            (e: any) =>
              !(
                (e?.type === 'StringLiteral' || e?.type === 'Literal') &&
                BUILD_INFO.test(String(e.value))
              ),
          )
          if (kept.length !== value.elements.length) {
            context.edit(lineOf(property), 'panda.buildinfo.json include', '')
            value.elements = kept
            changed = true
          }
        }

        // Panda v2 has no `clean` key (a type error): `panda codegen
        // --clean` does it, and the next steps run that
        if (name === 'clean') {
          properties.splice(properties.indexOf(property), 1)
          context.edit(lineOf(property), 'clean', '')
          changed = true
        }

        if (
          name === 'jsxFactory' &&
          (value.type === 'StringLiteral' || value.type === 'Literal') &&
          value.value === 'cerberus'
        ) {
          properties.splice(properties.indexOf(property), 1)
          context.edit(lineOf(property), "jsxFactory: 'cerberus'", '')
          changed = true
        }
      }
    })

    // Drop the createCerberusPreset import once nothing uses it
    if (
      changed &&
      presetLocal &&
      findReferences(j, root, presetLocal).length === 0
    ) {
      presetImports.forEach((p: ASTPath<any>) => {
        p.node.specifiers = p.node.specifiers.filter(
          (s: any) => s.local.name !== presetLocal,
        )
        if (p.node.specifiers.length === 0) removeStatement(p)
      })
    }
    return changed
  },
)
