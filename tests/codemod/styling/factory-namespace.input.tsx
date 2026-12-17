import * as jsx from 'styled-system/jsx'

const Card = jsx.cerberus('div', { base: { p: 'md' } })
type LinkProps = jsx.HTMLCerberusProps<'a'>

export const Page = (props: LinkProps) => (
  <jsx.cerberus.section>
    <Card />
    <jsx.Box />
    <a {...props} />
  </jsx.cerberus.section>
)
