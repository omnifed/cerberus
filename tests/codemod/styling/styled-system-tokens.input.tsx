import { token, type ColorToken, Token as AnyToken } from 'styled-system/tokens'
import type { Conditions } from 'styled-system/types'
import type { SpacingToken } from '@/styled-system/tokens'
import type { TokenCategory } from '../styled-system/tokens/index.js'
import * as tokens from 'styled-system/tokens'
export type { RadiusToken, ColorPalette } from 'styled-system/tokens'

export interface StemProps {
  color?: ColorToken
  gap?: SpacingToken
  condition?: keyof Conditions
  radius?: tokens.RadiusToken
  categories?: TokenCategory[]
}

export const stem = (color: ColorToken) => token(`colors.${color}` as AnyToken)
export const raw = tokens.token('colors.page.text.initial')
