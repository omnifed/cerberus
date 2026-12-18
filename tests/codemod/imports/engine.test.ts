/**
 * The import rewriting engine with tables of its own, for the branches the
 * v2 data doesn't use: flagged members of namespaces that keep their name.
 */
import {
  isCerberusSource,
  rewriteCerberusImports,
} from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import jscodeshift from 'jscodeshift'

function rewrite(source: string) {
  const j = jscodeshift.withParser('tsx')
  const root = j(source)
  const flags: string[] = []
  const changed = rewriteCerberusImports(
    j,
    root,
    {
      file: 'x.tsx',
      edit: () => {},
      flag: (line, rule, message) => flags.push(`${line} ${rule}: ${message}`),
      dependencies: () => ({}),
      cerberus: () => [],
      panda: () => null,
    },
    {
      table: new Map(),
      members: {
        Widget: {
          Old: 'New',
          Gone: {
            rule: 'avatar-context-removed',
            message: 'Widget.Gone was removed.',
            url: 'https://example.com',
          },
        },
      },
    },
  )
  return { changed, flags, output: root.toSource() }
}

describe('rewriteCerberusImports', () => {
  test('renames and flags members of a namespace that kept its name', () => {
    const { changed, flags, output } = rewrite(
      `import { Widget } from '@cerberus-design/react'\n<Widget.Old /> ;<Widget.Gone />`,
    )
    expect(changed).toBe(true)
    expect(output).toContain('<Widget.New />')
    expect(output).toContain('<Widget.Gone />')
    expect(flags).toEqual([
      '2 avatar-context-removed: Widget.Gone was removed.',
    ])
  })

  test('does the same through a namespace import', () => {
    const { flags, output } = rewrite(
      `import * as C from '@cerberus-design/react'\n<C.Widget.Old /> ;<C.Widget.Gone /> ;<C.Widget.Kept />`,
    )
    expect(output).toContain('<C.Widget.New />')
    expect(output).toContain('<C.Widget.Gone />')
    expect(output).toContain('<C.Widget.Kept />')
    expect(flags).toEqual([
      '2 avatar-context-removed: Widget.Gone was removed.',
    ])
  })

  test('leaves files without Cerberus imports alone', () => {
    expect(
      rewrite(`import { Widget } from 'other'\n<Widget.Old />`).changed,
    ).toBe(false)
  })
})

describe('isCerberusSource', () => {
  test('matches the package, its JSR alias and their deep paths', () => {
    expect(isCerberusSource('@cerberus-design/react')).toBe(true)
    expect(isCerberusSource('@cerberus-design/react/date-picker')).toBe(true)
    expect(isCerberusSource('@cerberus/react')).toBe(true)
    expect(isCerberusSource('@cerberus/react/table')).toBe(true)
    expect(isCerberusSource('@cerberus-design/data-grid')).toBe(false)
    expect(isCerberusSource('@cerberus-design/react/a/b')).toBe(false)
    expect(isCerberusSource(undefined)).toBe(false)
  })
})
