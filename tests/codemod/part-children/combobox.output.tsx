import { Combobox } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

declare const collection: any
declare const item: any

// v1 rendered the label in the dropdown; v2 moves it above the control
export const Label = () => (
  // TODO(cerberus-v2): v1 Combobox rendered its children inside its dropdown, so this part was there too. v2 Combobox reads a direct Label, Control, StartIcon, Input, ClearTrigger, Trigger, Positioner or Content child as that part, out of the dropdown, and drops a positioner's children. Keep only the items as children, use the label and startIcon props, and keep the part only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [combobox-part-child]
  <Combobox collection={collection}>
    <Combobox.Label>Fruit</Combobox.Label>
    <Combobox.ItemWithIndicator item={item}>Apple</Combobox.ItemWithIndicator>
  </Combobox>
)

// An aliased start icon, self-closing, in a fragment, with a spread
export const Icon = (props: any) => (
  // TODO(cerberus-v2): v1 Combobox rendered its children inside its dropdown, so this part was there too. v2 Combobox reads a direct Label, Control, StartIcon, Input, ClearTrigger, Trigger, Positioner or Content child as that part, out of the dropdown, and drops a positioner's children. Keep only the items as children, use the label and startIcon props, and keep the part only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [combobox-part-child]
  <Combobox collection={collection} {...props}>
    <>
      <Combobox.StartIcon />
    </>
  </Combobox>
)

// A namespace import, and a `*Parts` positioner with children
export const Positioned = () => (
  // TODO(cerberus-v2): v1 Combobox rendered its children inside its dropdown, so this part was there too. v2 Combobox reads a direct Label, Control, StartIcon, Input, ClearTrigger, Trigger, Positioner or Content child as that part, out of the dropdown, and drops a positioner's children. Keep only the items as children, use the label and startIcon props, and keep the part only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [combobox-part-child]
  <C.Combobox collection={collection}>
    <Combobox.Positioner>
      <C.Combobox.ItemWithIndicator item={item}>Apple</C.Combobox.ItemWithIndicator>
    </Combobox.Positioner>
  </C.Combobox>
)

// v1 ComboItemGroup rendered its own label and this one
export const GroupLabel = () => (
  // TODO(cerberus-v2): v1 ComboItemGroup rendered its own label from the label prop, then this label. Combobox.ItemGroupWithLabel reads a direct ComboboxItemGroupLabel child as its label, so only one label renders. Keep one: the label prop, or the child. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [combobox-item-group-label-child]
  <Combobox.ItemGroupWithLabel label="Fruit">
    <Combobox.ItemGroupLabel>Fruit</Combobox.ItemGroupLabel>
    <Combobox.ItemWithIndicator item={item}>Apple</Combobox.ItemWithIndicator>
  </Combobox.ItemGroupWithLabel>
)

// v1 ComboItemWithIndicator rendered its own indicator and this one
export const Indicator = () => (
  // TODO(cerberus-v2): v1 ComboItemWithIndicator rendered its own check indicator, then this one. Combobox.ItemWithIndicator reads a direct ComboboxItemIndicator child as its indicator, so only one renders, with this child's children instead of the check icon. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [combobox-item-indicator-child]
  <C.Combobox.ItemWithIndicator item={item}>
    <C.Combobox.ItemIndicator>✓</C.Combobox.ItemIndicator>
    Apple
  </C.Combobox.ItemWithIndicator>
)

// Near misses: items, groups with a label prop, and nested parts
export const NearMiss = () => (
  <Combobox collection={collection} label="Fruit">
    <Combobox.ItemGroupWithLabel label="Fruit">
      <Combobox.ItemWithIndicator item={item}>
        <span>
          <Combobox.ItemIndicator />
        </span>
        Apple
      </Combobox.ItemWithIndicator>
    </Combobox.ItemGroupWithLabel>
  </Combobox>
)
