import { Button, Carousel, Clipboard, Menu, Table, Tabs } from '@cerberus-design/react'

// One v1 file with the v1 objects and the flat parts side by side
export function Page() {
  return (
    <>
      <Tabs.Root>
        <Tabs.ListGroup>
          <Tabs.Trigger value="a">Object</Tabs.Trigger>
        </Tabs.ListGroup>
        <Tabs.List>
          <Tabs.Trigger value="b">Flat</Tabs.Trigger>
        </Tabs.List>
      </Tabs.Root>
      <Table caption="Object" sticky>
        <Table.Body />
      </Table>
      <Table.Root>
        <Table.Table />
      </Table.Root>
      <Carousel.El slideCount={2} showIndicators />
      <Carousel.Root slideCount={2} />
      <Clipboard.Root>
        <Clipboard.TriggerWithTooltip />
        <Clipboard.Trigger />
      </Clipboard.Root>
      <Menu>
        <Menu.Trigger asChild>
          <Button>Open</Button>
        </Menu.Trigger>
        <Menu.ContentGroup>
          <Menu.Item value="a">A</Menu.Item>
        </Menu.ContentGroup>
      </Menu>
    </>
  )
}
