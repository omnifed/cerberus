// The config still sets jsxFactory: 'cerberus': styled-system/jsx keeps
// exporting cerberus, so the import stays
// TODO(cerberus-v2): panda.config.ts sets jsxFactory: 'cerberus', so styled-system/jsx keeps exporting cerberus. v2 uses styled: remove jsxFactory from the config, then rename cerberus to styled. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#the-panda-factory-is-styled-cerberus-comes-from-react [factory-config-kept]
import { cerberus } from 'styled-system/jsx'
// TODO(cerberus-v2): panda.config.ts sets jsxFactory: 'cerberus', so styled-system/jsx keeps exporting cerberus. v2 uses styled: remove jsxFactory from the config, then rename HTMLCerberusProps to HTMLStyledProps. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#the-panda-factory-is-styled-cerberus-comes-from-react [factory-config-kept]
import type { HTMLCerberusProps } from 'styled-system/jsx'

export const Link = (props: HTMLCerberusProps<'a'>) => <cerberus.a {...props} />
