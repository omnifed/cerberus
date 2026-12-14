import { describe, expect, test } from 'bun:test'
import {
  findOutputProblems,
  hasUseClientDirective,
  placeUseClientDirective,
} from 'scripts/src/build-lib.ts'

describe('hasUseClientDirective', () => {
  test('finds the directive as the first statement', () => {
    expect(hasUseClientDirective("'use client'\n\nimport x from 'x'")).toBe(
      true,
    )
    expect(hasUseClientDirective('"use client";\nexport {}')).toBe(true)
  })

  test('skips leading comments', () => {
    expect(
      hasUseClientDirective("// file header\n/* license */\n'use client'\n"),
    ).toBe(true)
  })

  test('ignores a directive after other statements', () => {
    expect(hasUseClientDirective("import x from 'x'\n'use client'\n")).toBe(
      false,
    )
  })

  test('ignores the directive inside a comment', () => {
    expect(hasUseClientDirective(" * 'use client'\nexport const a = 1")).toBe(
      false,
    )
    expect(
      hasUseClientDirective(
        "/**\n * @example\n * 'use client'\n */\nexport {}",
      ),
    ).toBe(false)
  })
})

describe('hasUseClientDirective performance', () => {
  test('runs in linear time on repeated comment delimiters', () => {
    const start = performance.now()
    expect(hasUseClientDirective(`/*${'*//*'.repeat(50_000)}x`)).toBe(false)
    expect(
      hasUseClientDirective(`${'/* c */'.repeat(50_000)}'use client'`),
    ).toBe(true)
    expect(performance.now() - start).toBeLessThan(1000)
  })
})

describe('placeUseClientDirective', () => {
  // What Bun emits for a source that starts with 'use client'
  const bunOutput = [
    '// src/components/dialog/primitives.ts',
    'import { Dialog } from "@ark-ui/react/dialog";',
    '"use client";',
    'var x = Dialog;',
    '',
  ].join('\n')

  test('moves the directive to the first line of a client module', () => {
    const next = placeUseClientDirective(bunOutput, true)
    expect(next.startsWith("'use client';\n// src/components")).toBe(true)
    expect(next.match(/use client/g)).toHaveLength(1)
  })

  test('removes the directive from a server module', () => {
    const next = placeUseClientDirective(bunOutput, false)
    expect(next).not.toContain('use client')
    expect(next).toContain('var x = Dialog;')
  })

  test('adds the directive once when the output has none', () => {
    const next = placeUseClientDirective('export const a = 1;\n', true)
    expect(next).toBe("'use client';\nexport const a = 1;\n")
  })
})

describe('findOutputProblems', () => {
  test('passes valid client and server modules', () => {
    expect(
      findOutputProblems(
        '\'use client\';\nimport { jsx } from "react/jsx-runtime";\n',
        true,
      ),
    ).toEqual([])
    expect(findOutputProblems('export const a = 1;\n', false)).toEqual([])
  })

  test('flags the development JSX runtime', () => {
    expect(
      findOutputProblems(
        'import { jsxDEV } from "react/jsx-dev-runtime";\n',
        false,
      ),
    ).toEqual(['uses the development JSX runtime (react/jsx-dev-runtime)'])
  })

  test('flags a misplaced directive in a client module', () => {
    expect(
      findOutputProblems('import x from "x";\n"use client";\n', true),
    ).toEqual(["'use client' is not the first statement"])
  })

  test('flags a directive in a server module', () => {
    expect(findOutputProblems("'use client';\nexport {}\n", false)).toEqual([
      "has 'use client' but its source does not",
    ])
  })
})
