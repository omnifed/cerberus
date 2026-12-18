import {
  Option,
  OptionGroup,
  Select,
  Select as Picker,
  SelectLabel,
  SelectParts,
  SelectPositioner,
  type SelectCollectionItem,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

declare const collection: any
declare const items: SelectCollectionItem[]

// v1 rendered the label in the dropdown; v2 moves it above the control
export const Label = () => (
  <Select collection={collection}>
    <SelectLabel>Fruit</SelectLabel>
    {items.map((item) => (
      <Option key={item.value} item={item} />
    ))}
  </Select>
)

// A positioner with children, which v2 drops, under an alias
export const Positioned = () => (
  <Picker collection={collection}>
    <SelectPositioner>
      <Option item={items[0]} />
    </SelectPositioner>
  </Picker>
)

// Self-closing, in a fragment, a namespace import, a spread, and mixed use
export const Hidden = (props: any) => (
  <C.Select collection={collection} {...props}>
    <>
      <SelectParts.HiddenSelect name="fruit" />
    </>
    <C.SelectValueText />
  </C.Select>
)

// Near misses: options and groups are the content
export const NearMiss = () => (
  <Select collection={collection}>
    <OptionGroup>
      <Option item={items[0]} />
    </OptionGroup>
    <SelectParts.Item item={items[1]}>B</SelectParts.Item>
  </Select>
)
