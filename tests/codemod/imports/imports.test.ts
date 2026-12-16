import { imports } from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import { describeFixtures } from '../utils/fixtures'
import { applyTransform } from '../utils/run-transform'

describeFixtures(imports, import.meta.dir)

describe('v2/imports', () => {
  test('records each rewrite as an edit', () => {
    const { edits } = applyTransform(
      imports,
      `import { Thead, DialogHeadingProps } from '@cerberus-design/react/table'\n`,
    )
    expect(edits.map((e) => `${e.line}: ${e.from} → ${e.to}`)).toEqual([
      '1: Thead → Table.Header',
      '1: DialogHeadingProps → DialogTitleProps',
    ])
  })

  test('reads only JS and TS sources, not declaration files', () => {
    expect(imports.accepts('src/a.tsx')).toBe(true)
    expect(imports.accepts('src/a.mjs')).toBe(true)
    expect(imports.accepts('src/a.d.ts')).toBe(false)
    expect(imports.accepts('src/a.css')).toBe(false)
  })
})
