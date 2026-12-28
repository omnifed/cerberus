import { rgbaToString } from '@cerberus/figma/helpers'
import { SemanticToken } from '../semantic-tokens.types'
import { themes } from '../tokens'
import { VariableColor } from '../types'

export function createSemanticToken(
  theme: Exclude<keyof typeof themes, 'modes'>,
  path: string,
): SemanticToken {
  const data = themes[theme]

  const darkMode = data.modes['dark-mode'] as keyof typeof token.valuesByMode
  const lightMode = data.modes['light-mode'] as keyof typeof token.valuesByMode

  const tokens = data.tokens
  const token = tokens[path as keyof typeof tokens]

  if (!token) {
    throw new Error(`Token not found for path ${path}`)
  }

  const darkToken = _formatTokenValue(token.valuesByMode[darkMode], theme)
  const lighToken = _formatTokenValue(token.valuesByMode[lightMode], theme)

  // v3 Note: Remove this check & kill deprecated tokens
  const newGroups = ['bg', 'fg', 'dc']
  const group: string = String(token.name.split('/')[1])
  const deprecated: boolean = !newGroups.includes(group)

  return {
    deprecated,
    description: token.description,
    value: {
      base: darkToken,
      _dark: darkToken,
      _light: lighToken,
      _osDark: darkToken,
      _osLight: lighToken,
    },
  }
}

/**
 * Formats a token value as a reference to a PandaCSS color primitive or an RGB
 * value.
 *
 * Each theme registers its primitives without its own name, as `brand.20`. A
 * Figma variable that points at the shared `colors` collection has the name in
 * front, as `acheron.brand.20`, so it's removed here (#2976).
 *
 * @param value - The token value to format.
 * @param theme - The theme that the token belongs to.
 * @returns The formatted token value as a string.
 */
function _formatTokenValue(
  value: string | VariableColor,
  theme: string,
): string {
  if (typeof value === 'string') {
    const prefix = `${theme}.`
    const path = value.startsWith(prefix) ? value.slice(prefix.length) : value
    return `{colors.${path}}`
  } else if (typeof value === 'object') {
    return rgbaToString(value)
  }

  throw new Error(`Format of variable value is invalid: ${value}`)
}
