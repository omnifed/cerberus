import { token } from 'styled-system/tokens'
import type { Conditions, ColorToken, Token as AnyToken } from 'styled-system/types'
import type { SpacingToken } from '@/styled-system/types'
// TODO(cerberus-v2): Panda v2 has no TokenCategory type. Write the token categories you need as a union ('colors' | 'spacing' | …), or use keyof Tokens from styled-system/types. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#styled-system-type-changes [token-category-type-removed]
import type { TokenCategory } from '../styled-system/tokens/index.js'
import * as tokens from 'styled-system/tokens'
export type { RadiusToken, ColorPalette } from 'styled-system/types'

export interface StemProps {
  color?: ColorToken
  gap?: SpacingToken
  condition?: keyof Conditions
  // TODO(cerberus-v2): Panda v2's styled-system/tokens exports only token: import the RadiusToken type from styled-system/types. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#styled-system-type-changes [styled-system-type-removed]
  radius?: tokens.RadiusToken
  categories?: TokenCategory[]
}

export const stem = (color: ColorToken) => token(`colors.${color}` as AnyToken)
export const raw = tokens.token('colors.page.text.initial')
