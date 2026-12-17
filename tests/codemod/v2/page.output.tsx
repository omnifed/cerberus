'use client'

import { Button, Dialog, Tabs, Table, cerberus } from '@cerberus-design/react'
import { styled } from 'styled-system/jsx'
import { css } from 'styled-system/css'

const title = css({ _dark: { color: 'page.text.100' } })

export function Page() {
  return (
    <styled.main className="dark">
      <cerberus.h1 className={title}>Users</cerberus.h1>
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <Button shape="squared">Open</Button>
        </Dialog.Trigger>
        <Dialog>
          <Dialog.Title>Details</Dialog.Title>
        </Dialog>
      </Dialog.Root>
      <Tabs.Root>
        <Tabs.Trigger value="a">A</Tabs.Trigger>
        <Tabs.Content value="a">
          <Table.Header>
            <Table.Row>
              <Table.HeaderCol style={{ fontFamily: 'var(--font-mono)' }}>Name</Table.HeaderCol>
            </Table.Row>
          </Table.Header>
        </Tabs.Content>
      </Tabs.Root>
    </styled.main>
  )
}
