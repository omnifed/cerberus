import { describe, expect, test } from 'bun:test'
import { createCerberusPreset } from '@cerberus/panda-preset'
import { presetNames } from './preset-names'

// #2935: Panda v2 resolves a preset name from the app, and nothing an app
// installs gives it @pandacss/preset-base or preset-panda. Names here end up
// in @cerberus-design/react's dist/panda/preset.mjs and break `panda codegen`.
describe('createCerberusPreset presets', () => {
  test('names no preset as a string, at any depth', () => {
    expect(presetNames(createCerberusPreset())).toEqual([])
  })

  test("brings Panda's base and panda presets as objects, under their own names", () => {
    const names = (createCerberusPreset().presets ?? []).map((preset) =>
      typeof preset === 'object' && 'name' in preset ? preset.name : preset,
    )
    // createCerberusConfig's clean-panda-colors hook matches the panda one by
    // this name
    expect(names).toEqual([
      '@pandacss/preset-base',
      '@pandacss/preset-panda',
      '@cerberus/preset-cerberus-theme',
    ])
  })
})
