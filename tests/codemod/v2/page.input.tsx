'use client'

import {
  Button,
  DialogHeading,
  DialogProvider,
  DialogTrigger,
  Dialog,
  Tabs,
  Text,
  Thead,
  Tr,
  Th,
} from '@cerberus-design/react'
import { cerberus } from 'styled-system/jsx'
import { css } from 'styled-system/css'

const title = css({ _darkMode: { color: 'page.text.100' } })

export function Page() {
  return (
    <cerberus.main data-color-mode="dark">
      <Text as="h1" className={title}>Users</Text>
      <DialogProvider>
        <DialogTrigger asChild>
          <Button shape="default">Open</Button>
        </DialogTrigger>
        <Dialog>
          <DialogHeading>Details</DialogHeading>
        </Dialog>
      </DialogProvider>
      <Tabs.Root>
        <Tabs.Tab value="a">A</Tabs.Tab>
        <Tabs.Panel value="a">
          <Thead>
            <Tr>
              <Th style={{ fontFamily: 'var(--font-recursive)' }}>Name</Th>
            </Tr>
          </Thead>
        </Tabs.Panel>
      </Tabs.Root>
    </cerberus.main>
  )
}
