import { css } from '../styled-system/css'
import { Box } from '../styled-system/jsx'
import { Card } from './card'

// Not clear where it ends up, or what the value is
// TODO(cerberus-v2): d is the SVG path property in Panda, not display, so v2 applies no display here. If this ends up as a style prop or in css(), rename d to display. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#the-d-style-prop [d-style-prop]
const shared = { d: 'flex', gap: 'md' }
export const Unsure = ({ d, rest }: Props) => (
  // TODO(cerberus-v2): d is the SVG path property in Panda, not display, so v2 applies no display here. If this value is a display, rename d to display. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#the-d-style-prop [d-style-prop]
  <Box d={d} css={{ ...shared, d: { ...rest, md: 'flex' } }}>
    {/* TODO(cerberus-v2): d is the SVG path property in Panda, not display, so v2 applies no display here. If this ends up as a style prop or in css(), rename d to display. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#the-d-style-prop [d-style-prop] */}
    <Card d="flex" />
    {/* TODO(cerberus-v2): d is the SVG path property in Panda, not display, so v2 applies no display here. This already sets display too: remove d, or keep the value you want. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#the-d-style-prop [d-style-prop] */}
    <Box d="none" display="flex" />
    {/* TODO(cerberus-v2): d is the SVG path property in Panda, not display, so v2 applies no display here. If this value is a display, rename d to display. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#the-d-style-prop [d-style-prop] */}
    <div className={css({ d, color: 'red' })} />
    {/* TODO(cerberus-v2): d is the SVG path property in Panda, not display, so v2 applies no display here. This already sets display too: remove d, or keep the value you want. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#the-d-style-prop [d-style-prop] */}
    <div className={css({ d: 'none', display: 'grid' })} />
  </Box>
)
