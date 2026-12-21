// TODO(cerberus-v2): Panda v2's styled-system/types has no CssProperties. For a CSS property's values, use PropertyValueMap['<property>']; for the values a style prop takes, tokens included, use SystemProperties['<prop>'] or SystemStyleObject. All come from styled-system/types. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#styled-system-type-changes [css-properties-type-removed]
// TODO(cerberus-v2): Panda v2's styled-system/types has no RecipeConfig. Recipe and pattern config types come from @pandacss/dev; for style objects use SystemStyleObject. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#styled-system-type-changes [styled-system-type-removed]
import type { AnyString, CssProperties, CssVars, RecipeConfig } from 'styled-system/types'
// TODO(cerberus-v2): Panda v2 doesn't write styled-system/types/prop-type. For the values a style prop takes, tokens included, use SystemProperties['<prop>'] from styled-system/types (UtilityValues['color'] | CssProperties['color'] → SystemProperties['color']). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#styled-system-type-changes [prop-type-import-removed]
import type { UtilityValues } from 'styled-system/types/prop-type'
// TODO(cerberus-v2): Panda v2 doesn't write styled-system/types/csstype. For a CSS property's values, use PropertyValueMap['<property>'] from styled-system/types (Property.TextAlign → PropertyValueMap['textAlign']). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#styled-system-type-changes [csstype-import-removed]
import type { Property } from '@/styled-system/types/csstype'
// TODO(cerberus-v2): Panda v2 doesn't write styled-system/types/system-types. Import these types from styled-system/types, which exports most of them, and replace the ones it doesn't. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#styled-system-type-changes [styled-system-type-removed]
import type { SystemStyleObject } from 'styled-system/types/system-types'
import type { JsxStyleProps } from 'styled-system/types'

export type GapValue = UtilityValues['gap'] | CssVars | CssProperties['gap'] | AnyString
export type Align = Property.TextAlign
export type Styles = SystemStyleObject & JsxStyleProps
export type Config = RecipeConfig
