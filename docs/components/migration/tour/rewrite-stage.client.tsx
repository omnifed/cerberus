'use client'

import { css } from '@/styled-system/css'
import { Box, HStack } from '@/styled-system/jsx'
import { cerberus, Tabs } from '@cerberus-design/react'
import { useState } from 'react'

export interface TourFile {
  file: string
  /** Highlighted HTML of the file, before and after. */
  v1: string
  v2: string
}

const pane = css({
  '& pre': {
    bgColor: 'transparent!',
    fontSize: '0.78rem',
    h: { base: '18.75rem', lg: '21.875rem' },
    lineHeight: '1.7!',
    overflow: 'auto',
    py: '0.875rem',
    _focusVisible: {
      outline: '3px solid',
      outlineColor: 'action.border.focus',
      outlineOffset: '-3px',
    },
  },
  '& code': { display: 'grid', minW: 'max-content', p: '0' },
  '& .line': { minH: '1lh', px: '1.125rem' },
  '& [data-mark=changed]': {
    boxShadow: 'inset 3px 0 var(--mark)',
  },
  '& [data-mark=todo]': {
    bgColor: 'warning.text.100/16',
    boxShadow: 'inset 3px 0 token(colors.warning.text.100)',
    '& span': { color: 'warning.text.100!' },
  },
  '&[data-version=v1] [data-mark=changed]': {
    '--mark': 'colors.danger.text.100',
    bgColor: 'danger.text.100/11',
  },
  '&[data-version=v2] [data-mark=changed]': {
    '--mark': 'colors.success.text.100',
    bgColor: 'success.text.100/14',
  },
})

const version = css({
  color: 'page.text.200',
  cursor: 'pointer',
  fontSize: '0.8125rem',
  minH: { base: '11', lg: '8' },
  px: '0.75rem',
  rounded: 'lg',
  _hover: { color: 'page.text.initial' },
  _focusVisible: {
    outline: '3px solid',
    outlineColor: 'action.border.focus',
    outlineOffset: '-3px',
  },
  '&[aria-pressed=true]': {
    bgColor: 'action.navigation.initial/18',
    color: 'page.text.initial',
    fontWeight: '600',
  },
})

/** The sample app's files before and after, with what changed marked. */
export function RewriteStage(props: { files: TourFile[] }) {
  const [shown, setShown] = useState<'v1' | 'v2'>('v2')

  return (
    <Tabs.Root defaultValue={props.files[0].file}>
      <HStack
        borderBottomStyle="solid"
        borderBottomWidth="1px"
        borderColor="page.border.initial"
        flexWrap="wrap"
        gap="xs"
        justify="space-between"
        px="sm"
        rowGap="0"
      >
        <Tabs.ListGroup border="none" overflowX="auto" w="auto">
          {props.files.map(({ file }) => (
            <Tabs.Trigger
              fontSize="0.8125rem"
              key={file}
              px="xs"
              textTransform="none"
              whiteSpace="nowrap"
              value={file}
            >
              {file.split('/').pop()}
            </Tabs.Trigger>
          ))}
        </Tabs.ListGroup>
        <HStack
          border="1px solid"
          borderColor="page.border.initial"
          gap="0"
          my="sm"
          p="2px"
          rounded="xl"
        >
          {(['v1', 'v2'] as const).map((name) => (
            <cerberus.button
              aria-pressed={shown === name}
              className={version}
              key={name}
              onClick={() => setShown(name)}
              type="button"
            >
              {name}
            </cerberus.button>
          ))}
        </HStack>
      </HStack>
      {props.files.map((file) => (
        <Tabs.Content key={file.file} p="0" value={file.file}>
          <Box
            className={pane}
            dangerouslySetInnerHTML={{ __html: file[shown] }}
            data-version={shown}
          />
        </Tabs.Content>
      ))}
    </Tabs.Root>
  )
}
