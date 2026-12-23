import { ApiLinks } from '@/components/api-links'
import { CopyPageMenu } from '@/components/copy-page-menu'
import { MDXContent } from '@/components/mdx-content'
import { RevealTarget } from '@/components/migration/reveal-target.client'
import { LifecycleTag } from '@/components/ui/lifecycle-tag'
import { getDocPost, getDocSlugs } from '@/lib/docs-content'
import { getRoutePath } from '@/lib/route-path'
import { HStack, Stack } from '@/styled-system/jsx'
import { Show, Text } from '@cerberus-design/react'
import { notFound } from 'next/navigation'
import { Metadata } from 'next/types'
import { type PropsWithChildren } from 'react'

export const dynamic = 'force-static'

export async function generateStaticParams() {
  return getDocSlugs() ?? []
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params
  const routePath = getRoutePath(slug)

  const doc = getDocPost(routePath)
  if (!doc) return notFound()

  try {
    return {
      title: doc.title,
      description: doc.description,
      openGraph: {
        images: [`/og/${routePath}`],
      },
    }
  } catch {
    return {}
  }
}

// Component

type Props = {
  params: Promise<{ slug: string[] }>
}

export default async function DocsPage(props: PropsWithChildren<Props>) {
  const { slug } = await props.params
  const routePath = getRoutePath(slug)

  const doc = getDocPost(routePath)
  if (!doc) return notFound()

  const hasLinks =
    doc.ark ||
    doc.npm ||
    doc.recipe ||
    doc.source ||
    doc.panda ||
    doc.package ||
    doc.jsr

  return (
    <>
      <Stack
        bgColor="page.surface.initial/20"
        backdropFilter="auto"
        backdropBlur="16px"
        backdropSaturate="180%"
        border="1px solid"
        borderColor="page.border.initial/30"
        boxShadow="0 4px 30px rgba(0, 0, 0, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.2)"
        color="page.text.200"
        justify="center"
        pos="relative"
        minH={{ base: '12rem', lg: '19.625rem' }}
        pb="lg"
        pe={{ base: 'lg', lg: '0' }}
        ps={{ base: 'lg', lg: '4rem' }}
        pt={{ base: 'lg', lg: '0' }}
        rounded="xl"
        _system={{
          bgColor: 'page.surface.100',
          borderColor: 'page.border.100',
          boxShadow: 'none',
        }}
        style={{
          backdropFilter: 'var(--backdrop-blur) var(--backdrop-saturate)',
        }}
      >
        <HStack gap="md">
          <Text as="h1" color="inherit" textStyle="heading-md">
            {doc.title}
          </Text>
          <LifecycleTag state={doc.badgeState} />
        </HStack>
        <Text
          color="inherit"
          textStyle="body-md"
          w={{ base: 'full', lg: '3/4' }}
        >
          {doc.description}
        </Text>

        <Show when={hasLinks}>
          <HStack pt="2rem">
            <ApiLinks {...doc} />
          </HStack>
        </Show>
      </Stack>

      <HStack
        data-pagefind-ignore
        justify="flex-end"
        pos="relative"
        pb={{ base: 'md', lg: '0' }}
        pt="lg"
        w="full"
        zIndex="decorator"
      >
        <CopyPageMenu endpoint={`/llms/${doc.slugAsParams}`} />
      </HStack>

      <article
        data-pagefind-body
        data-pagefind-meta={`category:${doc.category}`}
        data-pagefind-filter={`section:docs`}
      >
        <MDXContent code={doc.code} />
        <RevealTarget />
      </article>
    </>
  )
}
