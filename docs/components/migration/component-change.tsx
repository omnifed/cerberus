import { FeatureBadge } from '@/components/ui/feature-badge'
import { css } from '@/styled-system/css'
import { Grid, HStack } from '@/styled-system/jsx'
import { cerberus } from '@cerberus-design/react'
import type { PropsWithChildren } from 'react'
import { FinderItem } from './finder.client'
import { Inline } from './inline'

// The page's tables and lists, quieter: these sit inside a section
const body = css({
  pb: 'lg',
  pt: 'xs',
  '& ul': { fontSize: 'sm', lineHeight: '1.55', pb: 'md' },
  '& ul li': { pb: '0.375rem' },
  '& > div:has(> table)': {
    border: 'none',
    fontSize: 'sm',
    my: '0',
    pb: 'md',
    rounded: 'none',
    '& table': { tableLayout: 'fixed' },
    '& :is(th, td)': {
      bgColor: 'transparent',
      backdropFilter: 'none!',
      border: 'none',
      boxShadow: 'none',
      lineHeight: '1.5',
      pe: 'md',
      ps: '0',
      py: 'sm',
      verticalAlign: 'top',
    },
    '& th': {
      color: 'page.text.100',
      fontSize: '0.8125rem',
      fontWeight: '400',
      py: 'xs',
    },
    '& td': {
      borderTopStyle: 'solid',
      borderTopWidth: '1px',
      borderColor: 'page.border.initial/60',
      color: 'page.text.200',
    },
    '& td code:not(.code)': {
      bgColor: 'transparent',
      color: 'success.text.100',
      fontFamily: 'mono',
      fontSize: '0.92em',
      overflowWrap: 'anywhere',
      p: '0',
    },
    '& td:first-child code:not(.code)': { color: 'page.text.200' },
  },
})

interface ComponentChangeProps {
  /** The section's id: links from TODO comments point at it. */
  id: string
  name: string
  summary: string
  /** The release its changes need, when that's after 2.0.0. */
  since?: string
}

/** One component's changes, in the finder. */
export function ComponentChange(
  props: PropsWithChildren<ComponentChangeProps>,
) {
  return (
    <FinderItem
      className={body}
      id={props.id}
      name={props.name}
      summary={
        <Grid
          alignItems="baseline"
          flex="1"
          gap={{ base: '2px', md: 'md' }}
          gridTemplateColumns={{ base: '1fr', md: '9.5rem minmax(0, 1fr)' }}
        >
          <HStack flexWrap="wrap" gap="sm">
            <cerberus.h3 fontWeight="600">{props.name}</cerberus.h3>
            {props.since && <FeatureBadge since={props.since} />}
          </HStack>
          <cerberus.span color="page.text.200" fontSize="sm" lineHeight="1.45">
            <Inline>{props.summary}</Inline>
          </cerberus.span>
        </Grid>
      }
    >
      {props.children}
    </FinderItem>
  )
}
