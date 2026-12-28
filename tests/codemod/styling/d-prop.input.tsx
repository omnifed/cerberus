import { css, cva } from 'styled-system/css'
import { Box, styled, type HTMLStyledProps } from 'styled-system/jsx'
import * as patterns from 'styled-system/patterns'
import { Dialog, Tabs } from '@cerberus/react'
import { Card } from './card'

const badge = cva({
  base: { d: 'inline-flex' },
  variants: { d: { flex: { color: 'red' } }, size: { sm: { 'd': 'none' } } },
  compoundVariants: [{ d: 'flex', css: { d: 'grid !important' } }],
})
const row = patterns.flex({ d: { base: 'none', md: 'flex' } })
const list = css({ _hover: { d: ['none', null, 'block'] } }, ok && { d: `flex!` })

export const Rewritten = ({ ok }: { ok: boolean }) => (
  <Box d="flex" _open={{ d: 'block' }}>
    <styled.div d={ok ? 'none' : 'table-cell'} />
    <styled.p d={(ok && 'inline') || undefined} css={{ d: 'block' as const }} />
    <Card css={{ d: 'grid' }} />
    <Dialog size="sm" d="flex">
      <Tabs.ListGroup d={{ base: 'flex', lg: 'block' }} />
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
