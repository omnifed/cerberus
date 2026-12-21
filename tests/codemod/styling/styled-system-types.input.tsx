import type { AnyString, CssProperties, CssVars, RecipeConfig } from 'styled-system/types'
import type { UtilityValues } from 'styled-system/types/prop-type'
import type { Property } from '@/styled-system/types/csstype'
import type { SystemStyleObject } from 'styled-system/types/system-types'
import type { JsxStyleProps } from 'styled-system/types'

export type GapValue = UtilityValues['gap'] | CssVars | CssProperties['gap'] | AnyString
export type Align = Property.TextAlign
export type Styles = SystemStyleObject & JsxStyleProps
export type Config = RecipeConfig
