import type { Preset } from '@pandacss/dev'

type PresetEntry = NonNullable<Preset['presets']>[number]

/**
 * Every preset given by name (a string Panda resolves from the app) anywhere
 * in a preset's tree, as `parent > name`.
 */
export function presetNames(preset: PresetEntry, trail = ''): string[] {
  if (typeof preset === 'string') return [`${trail}${preset}`]
  if (!preset || typeof preset !== 'object' || 'then' in preset) return []
  const name = 'name' in preset && preset.name ? String(preset.name) : '?'
  return (preset.presets ?? []).flatMap((child) =>
    presetNames(child, `${trail}${name} > `),
  )
}
