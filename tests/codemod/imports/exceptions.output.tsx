import {
  Table,
  Combobox,
  Pagination,
  DatePicker,
  Field,
  Menu,
  NotificationProvider,
  Rating,
  Slider,
} from '@cerberus-design/react'

export function Everything() {
  return (
    <>
      <Table.Root>
        <Table.Table>
          <Table.Caption>Users</Table.Caption>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCol>Name</Table.HeaderCol>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            <Table.Row>
              <Table.Cell>Ada</Table.Cell>
            </Table.Row>
          </Table.Body>
        </Table.Table>
      </Table.Root>
      <Combobox.ItemGroupWithLabel label="Fruit">
        <Combobox.ItemWithIndicator item={{ label: 'Apple', value: 'apple' }}>
          <Combobox.ItemText>Apple</Combobox.ItemText>
        </Combobox.ItemWithIndicator>
      </Combobox.ItemGroupWithLabel>
      <DatePicker.InputGroup />
      <DatePicker.Input />
      <DatePicker.RangeInputGroup />
      <Field.StatusIndicatorWithIcon />
      <Menu.ContentGroup>
        <Menu.ItemGroupLabel>Actions</Menu.ItemGroupLabel>
        <Menu.Item value="a">A</Menu.Item>
        <Menu.Item value="b">B</Menu.Item>
      </Menu.ContentGroup>
      <Pagination.PrevTriggerWithIcon />
      <Pagination.ItemList />
      <Pagination.CompactList />
      <Pagination.NextTriggerWithIcon />
      <Rating.RootProvider value={rating} />
      <Slider.RootProvider value={slider} />
      <Slider.RootProvider value={slider} />
      <NotificationProvider toaster={toaster} />
    </>
  )
}
