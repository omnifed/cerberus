// A namespace factory kept by the config is flagged once, at its opening
// tag, not again at its closing tag
import * as jsx from 'styled-system/jsx'

export const Section = () => (
  <jsx.cerberus.section>
    <jsx.cerberus.p>Copy</jsx.cerberus.p>
  </jsx.cerberus.section>
)
