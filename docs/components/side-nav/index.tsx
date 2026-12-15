'use client'

import { getDocPageNavItems, OrderedNavTree } from '@/lib/docs-content'
import { cerberus, For, Text } from '@cerberus-design/react'
import { LifecycleTag } from '../ui/lifecycle-tag'
import { usePathname } from 'next/navigation'
import { LinkItem } from './link-item'
import { NEW } from './tags'

export function SideNav() {
  const pathname = usePathname()
  const category = pathname.split('/')[2] || ''
  const items = getDocPageNavItems(category)
  return (
    <cerberus.nav minW="12.875rem" px="sm" py="lg" w="full">
      <NavList items={items as OrderedNavTree} />
    </cerberus.nav>
  )
}

type NavListProps = {
  items: OrderedNavTree
}

function NavList(props: NavListProps) {
  return (
    <For each={props.items}>
      {({ groupName, links }) => (
        <div key={groupName}>
          <Text
            color="page.text.100"
            px="sm"
            py="0.75rem"
            textStyle="heading-2xs"
          >
            {groupName}
          </Text>
          <For each={links}>
            {(item, idx) => (
              <LinkItem key={`${item.title}:${idx}`} href={item.href}>
                {item.title.replace(/data grid/i, '')}
                <LifecycleTag
                  state={
                    item.badgeState ??
                    (NEW.includes(item.href) ? 'preview' : null)
                  }
                  textStyle="label-sm"
                />
              </LinkItem>
            )}
          </For>
        </div>
      )}
    </For>
  )
}
