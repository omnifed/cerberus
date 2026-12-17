import {
  Button,
  Carousel,
  CarouselRoot,
  Clipboard,
  ClipboardTrigger,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Table,
  TableParts,
  Tabs,
  TabsList,
  TabsTrigger,
} from '@cerberus-design/react'

// One v1 file with the v1 objects and the flat parts side by side
export function Page() {
  return (
    <>
      <Tabs.Root>
        <Tabs.List>
          <Tabs.Tab value="a">Object</Tabs.Tab>
        </Tabs.List>
        <TabsList>
          <TabsTrigger value="b">Flat</TabsTrigger>
        </TabsList>
      </Tabs.Root>
      <Table.Root caption="Object" sticky>
        <Table.Body />
      </Table.Root>
      <TableParts.Root>
        <TableParts.Table />
      </TableParts.Root>
      <Carousel.Root slideCount={2} showIndicators />
      <CarouselRoot slideCount={2} showIndicators />
      <Clipboard.Root>
        <Clipboard.Trigger />
        <ClipboardTrigger />
      </Clipboard.Root>
      <Menu>
        <MenuTrigger>
          <Button>Open</Button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem value="a">A</MenuItem>
        </MenuContent>
      </Menu>
    </>
  )
}
