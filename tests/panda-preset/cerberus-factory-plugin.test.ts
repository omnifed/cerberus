import { describe, expect, test } from 'bun:test'
import {
  cerberusFactoryPlugin,
  createCerberusConfig,
  resolveJsxModule,
  rewriteCerberusFactoryImports,
} from '@cerberus/panda-preset'

describe('rewriteCerberusFactoryImports', () => {
  test('aliases styled as cerberus and keeps the other imports', () => {
    const source = "import { Button, cerberus } from '@cerberus-design/react'"
    expect(rewriteCerberusFactoryImports(source)).toBe(
      "import { Button } from '@cerberus-design/react'; import { styled as cerberus } from 'styled-system/jsx';",
    )
  })

  test('keeps a local alias', () => {
    const source = 'import { cerberus as c } from "@cerberus-design/react";'
    expect(rewriteCerberusFactoryImports(source)).toBe(
      "import { styled as c } from 'styled-system/jsx';",
    )
  })

  test('handles multi-line imports and the JSR package name', () => {
    const source = "import {\n  Tag,\n  cerberus,\n} from '@cerberus/react'\n"
    expect(rewriteCerberusFactoryImports(source)).toBe(
      "import { Tag } from '@cerberus/react'; import { styled as cerberus } from 'styled-system/jsx';\n",
    )
  })

  test('uses the given JSX module', () => {
    const source = "import { cerberus } from '@cerberus-design/react'"
    expect(
      rewriteCerberusFactoryImports(source, {
        jsxModule: '@/styled-system/jsx',
      }),
    ).toBe("import { styled as cerberus } from '@/styled-system/jsx';")
  })

  test('matches extra modules', () => {
    const source = "import { cerberus } from '../../system/index'"
    expect(
      rewriteCerberusFactoryImports(source, {
        modules: [/(^|\/)system(\/index)?$/],
      }),
    ).toBe("import { styled as cerberus } from 'styled-system/jsx';")
  })

  test('leaves other imports alone', () => {
    const sources = [
      "import { Button } from '@cerberus-design/react'",
      "import { cerberus } from './my-factory'",
      "import type { cerberus } from '@cerberus-design/react'",
      "import { cerberusTheme } from '@cerberus-design/react'",
    ]
    for (const source of sources) {
      expect(rewriteCerberusFactoryImports(source)).toBe(source)
    }
  })

  test('runs in linear time on unclosed braces', () => {
    const start = performance.now()
    rewriteCerberusFactoryImports(`cerberus ${'import {'.repeat(50_000)}`)
    expect(performance.now() - start).toBeLessThan(1000)
  })
})

describe('resolveJsxModule', () => {
  test('defaults to the outdir name', () => {
    expect(resolveJsxModule()).toBe('styled-system/jsx')
    expect(resolveJsxModule({ outdir: 'src/panda' })).toBe('panda/jsx')
  })

  test('reads importMap', () => {
    expect(resolveJsxModule({ importMap: '@acme/styles' })).toBe(
      '@acme/styles/jsx',
    )
    expect(
      resolveJsxModule({ importMap: { jsx: '@/styled-system/jsx' } }),
    ).toBe('@/styled-system/jsx')
    expect(resolveJsxModule({ importMap: [{ jsx: ['a/jsx', 'b/jsx'] }] })).toBe(
      'a/jsx',
    )
  })
})

describe('cerberusFactoryPlugin', () => {
  test('returns nothing when a file has no factory import', () => {
    const hook = cerberusFactoryPlugin().hooks?.['parser:before']
    const handler = typeof hook === 'function' ? hook : hook?.handler
    expect(
      handler?.({ filePath: 'a.tsx', content: "import { Box } from 'x'" }),
    ).toBeUndefined()
  })

  test('createCerberusConfig registers it before user plugins', () => {
    const config = createCerberusConfig({
      importMap: { jsx: '@/styled-system/jsx' },
      plugins: [{ name: 'user' }],
    })
    const names = config.plugins?.map((plugin) => plugin.name)
    expect(names).toEqual(['clean-panda-colors', 'cerberus-factory', 'user'])
  })
})
