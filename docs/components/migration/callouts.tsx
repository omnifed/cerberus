'use client'

import { Box } from '@/styled-system/jsx'
import { Admonition } from '@cerberus-design/react'
import type { PropsWithChildren, ReactNode } from 'react'

/** Like the site's admonitions, for Markdown text with links in it. */
export function WarningCallout(props: PropsWithChildren) {
  return (
    <Callout>
      <Admonition
        heading="Warning"
        palette="warning"
        rounded="2xl"
        usage="outlined"
      >
        <Admonition.Description asChild>
          <div>{props.children}</div>
        </Admonition.Description>
      </Admonition>
    </Callout>
  )
}

export function NoteCallout(props: PropsWithChildren) {
  return (
    <Callout>
      <Admonition heading="Note" palette="page" rounded="2xl" usage="outlined">
        <Admonition.Description asChild>
          <div>{props.children}</div>
        </Admonition.Description>
      </Admonition>
    </Callout>
  )
}

function Callout(props: { children: ReactNode }) {
  return (
    <Box
      mb="lg"
      mt="md"
      css={{
        '& [data-part=description] p, & [data-slot=description] p': {
          color: 'inherit',
          pb: '0',
          textStyle: 'inherit',
        },
      }}
    >
      {props.children}
    </Box>
  )
}
