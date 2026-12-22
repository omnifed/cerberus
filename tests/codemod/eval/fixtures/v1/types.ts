import type { CerberusProps } from '@cerberus-design/react'
import type { CssProperties } from 'styled-system/types'
import type { UtilityValues } from 'styled-system/types/prop-type'
import type { Property } from 'styled-system/types/csstype'

export type BoxProps = CerberusProps & { label: string }

export interface Theme {
  surface: UtilityValues['colors'] | CssProperties['color']
  align: Property.TextAlign
}
