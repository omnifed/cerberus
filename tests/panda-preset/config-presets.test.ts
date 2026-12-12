import { describe, expect, test } from 'bun:test'
import type { Preset } from '@pandacss/types'
import { createCerberusConfig } from '@cerberus/panda-preset'

const alpha: Preset = {
  name: 'a',
  themes: { alpha: { tokens: {} } },
  staticCss: { themes: ['alpha'] },
}

const beta: Preset = {
  name: 'b',
  themes: { beta: { tokens: {} } },
  staticCss: { themes: ['beta'] },
}

const gamma: Preset = {
  name: 'c',
  themes: { gamma: { tokens: {} } },
  staticCss: { themes: ['gamma'] },
}

describe('createCerberusConfig presets', () => {
  test('merges the themes of every synchronous preset', () => {
    const config = createCerberusConfig({ presets: [alpha, beta] })

    expect(Object.keys(config.themes ?? {})).toEqual(['alpha', 'beta'])
    expect(config.staticCss?.themes).toEqual(['alpha', 'beta'])
  })

  test('a later preset wins when two presets define the same theme', () => {
    const first: Preset = {
      name: 'first',
      themes: { shared: { tokens: { colors: { shade: { value: 'red' } } } } },
    }
    const second: Preset = {
      name: 'second',
      themes: { shared: { tokens: { colors: { shade: { value: 'blue' } } } } },
    }

    const config = createCerberusConfig({ presets: [first, second] })

    expect(config.themes?.shared).toEqual({
      tokens: { colors: { shade: { value: 'blue' } } },
    })
  })

  test('themes passed in options win over preset themes', () => {
    const config = createCerberusConfig({
      presets: [alpha],
      themes: { alpha: { tokens: { colors: { own: { value: 'green' } } } } },
    })

    expect(config.themes?.alpha).toEqual({
      tokens: { colors: { own: { value: 'green' } } },
    })
  })

  test('ignores string presets', () => {
    const config = createCerberusConfig({
      presets: ['@pandacss/preset-base', alpha],
    })

    expect(Object.keys(config.themes ?? {})).toEqual(['alpha'])
    expect(config.staticCss?.themes).toEqual(['alpha'])
  })

  test('does not throw on a Promise preset and still merges the others', () => {
    const config = createCerberusConfig({
      presets: [Promise.resolve(gamma), alpha, beta],
    })

    expect(Object.keys(config.themes ?? {})).toEqual(['alpha', 'beta'])
    expect(config.staticCss?.themes).toEqual(['alpha', 'beta'])
  })
})
