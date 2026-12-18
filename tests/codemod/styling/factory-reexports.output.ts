// A barrel: the names it exports stay, so its importers keep working
export { styled as cerberus, Box } from 'styled-system/jsx'
export { styled as factory } from '../styled-system/jsx'
export type { HTMLStyledProps as HTMLCerberusProps } from 'styled-system/jsx'
// TODO(cerberus-v2): This re-exports @/styled-system/jsx, whose factory is styled in v2: files that import cerberus or the HTMLCerberusProps types from this file need styled and HTMLStyledProps. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#the-panda-factory-is-styled-cerberus-comes-from-react [factory-reexport]
export * from '@/styled-system/jsx'
export * from 'styled-system/css'
