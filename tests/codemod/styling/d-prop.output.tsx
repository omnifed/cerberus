import { css, cva } from 'styled-system/css'
import { Box, styled, type HTMLStyledProps } from 'styled-system/jsx'
import * as patterns from 'styled-system/patterns'
import { Dialog, Tabs } from '@cerberus/react'
import { Card } from './card'

const badge = cva({
  base: { display: 'inline-flex' },
  variants: { d: { flex: { color: 'red' } }, size: { sm: { 'display': 'none' } } },
  compoundVariants: [{ d: 'flex', css: { display: 'grid !important' } }],
})
const row = patterns.flex({ display: { base: 'none', md: 'flex' } })
const list = css({ _hover: { display: ['none', null, 'block'] } }, ok && { display: `flex!` })

export const Rewritten = ({ ok }: { ok: boolean }) => (
  <Box display="flex" _open={{ display: 'block' }}>
    <styled.div display={ok ? 'none' : 'table-cell'} />
    <styled.p display={(ok && 'inline') || undefined} css={{ display: 'block' as const }} />
    <Card css={{ display: 'grid' }} />
    <Dialog size="sm" display="flex">
      <Tabs.ListGroup display={{ base: 'flex', lg: 'block' }} />
    </Dialog>
  </Box>
)

// SVG paths keep their d
export const Paths = ({ data }: { data: string }) => (
  <svg>
    <path d="M0 0" className={css({ d: 'none' })} css={{ d: 'none' }} />
    <styled.path d="none" />
    <Box as="path" d="none" />
    <Box as={'path'} d={data} />
    <Box d="M4 4h8" css={{ '& path': { d: 'none' } }} style={{ d: 'none' }} />
    <div d="flex" css={{ d: 'flex' }} />
    <Card d={data} />
    <Card d />
  </svg>
)
chart({ d: 'none' })
const { d } = row
