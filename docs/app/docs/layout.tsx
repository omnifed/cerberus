import { AppBar } from '@/components/app-bar'
import { DocsPageLayout } from '@/components/page-layout'
import { SceneMatcher } from '@/components/scenes/scene-matcher'
import { SideNav } from '@/components/side-nav'
import { Box, HStack, Scrollable } from '@/styled-system/jsx'
import type { PropsWithChildren } from 'react'

export default async function DocsLayout(props: PropsWithChildren<object>) {
  return (
    <HStack
      alignItems="flex-start"
      gap="0"
      h="calc(100dvh - var(--nav-height))"
      minW="48rem"
      overflow="hidden"
      pt="md"
    >
      <Box h="full" pb="md" pt="md" pl="md" pos="relative" w="21rem">
        <HStack
          data-pagefind-ignore
          data-placement="right"
          bgColor="page.surface.100"
          border="1px solid"
          borderColor="page.border.initial"
          gap="0"
          h="full"
          overflow="hidden"
          opacity="0"
          rounded="lg"
          w="full"
          _motionSafe={{
            animationStyle: 'slide-fade-in',
            animationDuration: 'slowest',
            animationDelay: '300ms',
            animationFillMode: 'forwards',
          }}
          _motionReduce={{
            animation: 'none',
            opacity: 1,
          }}
        >
          <AppBar />
          <Scrollable direction="vertical" h="full" overflowX="hidden">
            <SideNav />
          </Scrollable>
        </HStack>
      </Box>

      <Box flex="2" h="full" minW="0">
        <DocsPageLayout>{props.children}</DocsPageLayout>
      </Box>

      <Box
        bgGradient="to-tr"
        gradientFrom="page.surface.initial"
        gradientTo="transparent"
        pos="fixed"
        top="0"
        left="0"
        h="full"
        w="full"
        zIndex="-9"
      />
      <SceneMatcher />
    </HStack>
  )
}
