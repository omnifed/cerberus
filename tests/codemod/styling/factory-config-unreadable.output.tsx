// jsxFactory isn't a literal: the codemod can't tell what jsx exports
// TODO(cerberus-v2): cerberus from styled-system is styled in v2 once the Panda config sets jsxFactory: 'styled' (the default), but panda.config.ts doesn't set jsxFactory in a way the codemod can read. Check the config that generates styled-system/jsx: remove any jsxFactory: 'cerberus', then rename cerberus to styled. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#the-panda-factory-is-styled-cerberus-comes-from-react [factory-unconfirmed]
import { cerberus } from 'styled-system/jsx'

export const Link = () => <cerberus.a href="/" />
