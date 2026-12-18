// A namespace factory kept by the config is flagged once, at its opening
// tag, not again at its closing tag
import * as jsx from 'styled-system/jsx'

export const Section = () => (
  // TODO(cerberus-v2): panda.config.ts sets jsxFactory: 'cerberus', so styled-system/jsx keeps exporting cerberus. v2 uses styled: remove jsxFactory from the config, then rename jsx.cerberus to jsx.styled. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#the-panda-factory-is-styled-cerberus-comes-from-react [factory-config-kept]
  <jsx.cerberus.section>
    {/* TODO(cerberus-v2): panda.config.ts sets jsxFactory: 'cerberus', so styled-system/jsx keeps exporting cerberus. v2 uses styled: remove jsxFactory from the config, then rename jsx.cerberus to jsx.styled. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#the-panda-factory-is-styled-cerberus-comes-from-react [factory-config-kept] */}
    <jsx.cerberus.p>Copy</jsx.cerberus.p>
  </jsx.cerberus.section>
)
