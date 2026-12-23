'use client'

import { TableOfContents } from '@/components/toc'
import { getDocPost } from '@/lib/docs-content'
import { getRoutePath } from '@/lib/route-path'
import { Box, Container, HStack } from '@/styled-system/jsx'
import { Show } from '@cerberus-design/react'
import { useParams } from 'next/navigation'
import { type PropsWithChildren } from 'react'

export function DocsPageLayout(props: PropsWithChildren<object>) {
  const { slug } = useParams()
  const post = getDocPost(getRoutePath(slug))

  return (
    <HStack
      data-slot="page-layout"
      alignItems="flex-start"
      h="full"
      gap="0"
      overflowY="auto"
      pos="relative"
      pb="md"
      w="full"
      css={{
        scrollBehavior: 'smooth',
        scrollbarGutter: 'stable',
        '&::-webkit-scrollbar': {
          display: 'none',
        },
      }}
    >
      <Container
        minW="0"
        px={{ base: 'md', lg: '2xl' }}
        py={{
          base: 'lg',
          lg: 'md',
        }}
        w="full"
        zIndex="1"
      >
        {props.children}
      </Container>

      <Box
        data-pagefind-ignore
        display={{ base: 'none', lg: 'block' }}
        flexShrink="0"
        h="full"
        pos="sticky"
        pr="md"
        py="lg"
        top="lg"
        w="20rem"
      >
        <Show when={post?.toc}>
          <TableOfContents items={post?.toc ?? []} />
        </Show>
      </Box>
    </HStack>
  )
}
