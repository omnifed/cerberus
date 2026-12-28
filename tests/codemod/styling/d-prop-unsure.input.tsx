import { css } from '../styled-system/css'
import { Box } from '../styled-system/jsx'
import { Card } from './card'

// Not clear where it ends up, or what the value is
const shared = { d: 'flex', gap: 'md' }
export const Unsure = ({ d, rest }: Props) => (
  <Box d={d} css={{ ...shared, d: { ...rest, md: 'flex' } }}>
    <Card d="flex" />
    <Box d="none" display="flex" />
    <div className={css({ d, color: 'red' })} />
    <div className={css({ d: 'none', display: 'grid' })} />
  </Box>
)
