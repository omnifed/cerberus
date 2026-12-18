import { Option, OptionGroup, Select, Select as Picker, type SelectCollectionItem } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

declare const collection: any
declare const items: SelectCollectionItem[]

// v1 rendered the label in the dropdown; v2 moves it above the control
export const Label = () => (
  // TODO(cerberus-v2): v1 Select rendered its children inside its dropdown, so this part was there too. v2 Select reads a direct Label, Control, Trigger, ValueText, Indicator, ClearTrigger, Positioner, Content or HiddenSelect child as that part, out of the dropdown, and drops a positioner's children. Keep only the options as children, and the part only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [select-part-child]
  <Select collection={collection}>
    <Select.Label>Fruit</Select.Label>
    {items.map((item) => (
      <Option key={item.value} item={item} />
    ))}
  </Select>
)

// A positioner with children, which v2 drops, under an alias
export const Positioned = () => (
  // TODO(cerberus-v2): v1 Select rendered its children inside its dropdown, so this part was there too. v2 Select reads a direct Label, Control, Trigger, ValueText, Indicator, ClearTrigger, Positioner, Content or HiddenSelect child as that part, out of the dropdown, and drops a positioner's children. Keep only the options as children, and the part only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [select-part-child]
  <Picker collection={collection}>
    <Select.Positioner>
      <Option item={items[0]} />
    </Select.Positioner>
  </Picker>
)

// Self-closing, in a fragment, a namespace import, a spread, and mixed use
export const Hidden = (props: any) => (
  // TODO(cerberus-v2): v1 Select rendered its children inside its dropdown, so this part was there too. v2 Select reads a direct Label, Control, Trigger, ValueText, Indicator, ClearTrigger, Positioner, Content or HiddenSelect child as that part, out of the dropdown, and drops a positioner's children. Keep only the options as children, and the part only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [select-part-child]
  <C.Select collection={collection} {...props}>
    <>
      <Select.HiddenSelect name="fruit" />
    </>
    <C.Select.ValueText />
  </C.Select>
)

// Near misses: options and groups are the content
export const NearMiss = () => (
  <Select collection={collection}>
    <OptionGroup>
      <Option item={items[0]} />
    </OptionGroup>
    <Select.Item item={items[1]}>B</Select.Item>
  </Select>
)
