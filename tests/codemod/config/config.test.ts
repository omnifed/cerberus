import { config, designSystemFor } from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import { describeFixtures } from '../utils/fixtures'
import { applyTransform } from '../utils/run-transform'

describeFixtures(config, import.meta.dir)

describe('v2/config', () => {
  test('designSystem is the name the app installs Cerberus under', () => {
    expect(designSystemFor({})).toBe('@cerberus-design/react')
    expect(designSystemFor({ '@cerberus-design/react': '^1.9.0' })).toBe(
      '@cerberus-design/react',
    )
    expect(
      designSystemFor({
        '@cerberus/react': 'npm:@cerberus-design/react@^1.9.0',
      }),
    ).toBe('@cerberus/react')
    // The Data Grid design system includes React
    expect(
      designSystemFor({
        '@cerberus-design/react': '^1.9.0',
        '@cerberus-design/data-grid': '^1.9.0',
      }),
    ).toBe('@cerberus-design/data-grid')
    expect(designSystemFor({ other: 'npm:left-pad@1' })).toBe(
      '@cerberus-design/react',
    )
  })

  test('reads the dependencies of the nearest package.json', () => {
    const { output, edits } = applyTransform(
      config,
      `import { createCerberusConfig, createCerberusPreset } from '@cerberus/panda-preset'\nexport default createCerberusConfig({ presets: [createCerberusPreset()] })\n`,
      'panda.config.ts',
      { '@cerberus/react': 'npm:@cerberus-design/react@^1.9.0' },
    )
    expect(output).toContain("designSystem: '@cerberus/react'")
    expect(edits[0]).toMatchObject({
      from: 'presets: [createCerberusPreset()]',
      to: "designSystem: '@cerberus/react'",
    })
  })

  test('keeps an existing designSystem and still drops the preset', () => {
    const { output } = applyTransform(
      config,
      `import { createCerberusConfig, createCerberusPreset } from '@jsr/cerberus__panda-preset'\nexport default createCerberusConfig({\n  designSystem: '@cerberus-design/data-grid',\n  presets: [createCerberusPreset({})],\n})\n`,
      'panda.config.ts',
    )
    expect(output).toBe(
      `import { createCerberusConfig } from '@jsr/cerberus__panda-preset'\nexport default createCerberusConfig({\n  designSystem: '@cerberus-design/data-grid',\n})\n`,
    )
  })
})
