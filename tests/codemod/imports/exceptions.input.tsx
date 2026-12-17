import {
  Caption,
  ComboItemGroup,
  ComboItemText,
  ComboItemWithIndicator,
  CompactText,
  DatePickerInput,
  DatePickerInputEl,
  FieldStatusIndicator,
  ItemList,
  MenuContent,
  MenuItem,
  MenuItemEl,
  MenuGroupLabel,
  NextTrigger,
  NotificationProvider,
  PrevTrigger,
  RangePickerInput,
  RatingGroupRootProvider,
  Slider,
  SliderProvider,
  TableEl,
  TableRoot,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@cerberus-design/react'

export function Everything() {
  return (
    <>
      <TableRoot>
        <TableEl>
          <Caption>Users</Caption>
          <Thead>
            <Tr>
              <Th>Name</Th>
            </Tr>
          </Thead>
          <Tbody>
            <Tr>
              <Td>Ada</Td>
            </Tr>
          </Tbody>
        </TableEl>
      </TableRoot>
      <ComboItemGroup label="Fruit">
        <ComboItemWithIndicator item={{ label: 'Apple', value: 'apple' }}>
          <ComboItemText>Apple</ComboItemText>
        </ComboItemWithIndicator>
      </ComboItemGroup>
      <DatePickerInput />
      <DatePickerInputEl />
      <RangePickerInput />
      <FieldStatusIndicator />
      <MenuContent>
        <MenuGroupLabel>Actions</MenuGroupLabel>
        <MenuItem value="a">A</MenuItem>
        <MenuItemEl value="b">B</MenuItemEl>
      </MenuContent>
      <PrevTrigger />
      <ItemList />
      <CompactText />
      <NextTrigger />
      <RatingGroupRootProvider value={rating} />
      <SliderProvider value={slider} />
      <Slider.Provider value={slider} />
      <NotificationProvider toaster={toaster} />
    </>
  )
}
