import * as jsx from 'styled-system/jsx'

const Card = jsx.styled('div', { base: { p: 'md' } })
type LinkProps = jsx.HTMLStyledProps<'a'>

export const Page = (props: LinkProps) => (
  <jsx.styled.section>
    <Card />
    <jsx.Box />
    <a {...props} />
  </jsx.styled.section>
)
