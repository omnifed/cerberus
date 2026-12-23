'use client'

import { APP_BAR_LINKS } from '@/components/app-bar/links'
import { LinkItem } from '@/components/link-item'
import { SideNav } from '@/components/side-nav'
import { LinksList } from '@/components/toc/links-list'
import { getDocPost } from '@/lib/docs-content'
import { getRoutePath } from '@/lib/route-path'
import { Box, Grid, HStack, Scrollable } from '@/styled-system/jsx'
import { ListBoxes, Menu as MenuIcon } from '@carbon/icons-react'
import { Button, For, Popover, Show } from '@cerberus-design/react'
import { useParams } from 'next/navigation'
import {
  useState,
  type MouseEvent,
  type PropsWithChildren,
  type ReactElement,
} from 'react'

/**
 * The docs navigation on small screens, where the side menu and the table of
 * contents don't fit next to the page. Both open in a popover, which doesn't
 * trap focus or lock scrolling.
 */
export function DocsMenu() {
  const { slug } = useParams<{ slug?: string[] }>()
  const toc = getDocPost(getRoutePath(slug))?.toc ?? []

  return (
    <HStack
      data-pagefind-ignore
      bgColor="page.surface.100"
      borderBottom="1px solid"
      borderColor="page.border.initial"
      display={{ base: 'flex', lg: 'none' }}
      flexShrink="0"
      justify="space-between"
      px="md"
      w="full"
    >
      <MenuPopover
        icon={<MenuIcon />}
        label="Menu"
        placement="bottom-start"
        title="Docs menu"
      >
        <Grid
          borderBottom="1px solid"
          borderColor="page.border.initial"
          columns={3}
          gap="xs"
          pb="md"
          pt="sm"
          px="sm"
        >
          <For each={APP_BAR_LINKS}>
            {({ Icon, ...item }) => (
              <LinkItem key={item.label} icon={<Icon size={20} />} {...item}>
                {item.label}
              </LinkItem>
            )}
          </For>
        </Grid>
        <SideNav />
      </MenuPopover>

      <Show when={toc.length > 0}>
        <MenuPopover
          icon={<ListBoxes />}
          label="On this page"
          placement="bottom-end"
          title="On this page"
        >
          <Box css={{ '& a': { py: 'xs' } }} p="lg">
            <LinksList items={toc} />
          </Box>
        </MenuPopover>
      </Show>
    </HStack>
  )
}

interface MenuPopoverProps {
  icon: ReactElement
  label: string
  placement: 'bottom-start' | 'bottom-end'
  title: string
}

function MenuPopover(props: PropsWithChildren<MenuPopoverProps>) {
  const [open, setOpen] = useState(false)

  // Both menus hold only links, and following one is done with the menu
  const closeOnLink = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest('a')) setOpen(false)
  }

  return (
    <Popover
      onOpenChange={(details) => setOpen(details.open)}
      open={open}
      positioning={{ placement: props.placement }}
      trigger={
        <Button usage="ghost">
          {props.icon}
          {props.label}
        </Button>
      }
    >
      <Popover.Title srOnly>{props.title}</Popover.Title>
      <Scrollable direction="vertical" onClick={closeOnLink}>
        {props.children}
      </Scrollable>
    </Popover>
  )
}
