import {
  Option,
  OptionGroup,
  OptionGroupLabel,
  OptionGroupLabel as GroupLabel,
  Select,
  type SelectCollectionItem,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

declare const item: SelectCollectionItem

// v1 rendered the label where it was; v2 moves it to the top
export const LabelLast = () => (
  // TODO(cerberus-v2): v1 OptionGroup rendered its children in their order. v2 OptionGroup is Select.ItemGroupWithLabel, which reads OptionGroupLabel children as its one label: it moves to the top, several merge into one, and an empty one isn't rendered. Keep one label with children, first, or use the label prop. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [option-group-label-child]
  <OptionGroup>
    <Option item={item} />
    <OptionGroupLabel>Fruit</OptionGroupLabel>
  </OptionGroup>
)

// Two labels, one aliased, through a fragment: v2 merges them into one
export const TwoLabels = () => (
  // TODO(cerberus-v2): v1 OptionGroup rendered its children in their order. v2 OptionGroup is Select.ItemGroupWithLabel, which reads OptionGroupLabel children as its one label: it moves to the top, several merge into one, and an empty one isn't rendered. Keep one label with children, first, or use the label prop. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [option-group-label-child]
  <OptionGroup>
    <>
      <OptionGroupLabel>Fruit</OptionGroupLabel>
      <GroupLabel>Sweet</GroupLabel>
    </>
    <Option item={item} />
  </OptionGroup>
)

// An empty self-closing label, under a namespace import: v2 skips it
export const EmptyLabel = () => (
  // TODO(cerberus-v2): v1 OptionGroup rendered its children in their order. v2 OptionGroup is Select.ItemGroupWithLabel, which reads OptionGroupLabel children as its one label: it moves to the top, several merge into one, and an empty one isn't rendered. Keep one label with children, first, or use the label prop. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [option-group-label-child]
  <C.OptionGroup>
    <C.Select.ItemGroupLabel />
    <C.Option item={item} />
  </C.OptionGroup>
)

// v1 Option ignored its children and showed item.label
export const OptionChildren = () => (
  <>
    {/* TODO(cerberus-v2): v1 Option ignored its children and showed the item's label. v2 Option shows its children instead of the label, and reads a SelectItemText or SelectItemIndicator child as that part. Remove them to keep the v1 label. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [select-option-children] */}
    <Option item={item}>Apple</Option>
    {/* TODO(cerberus-v2): v1 Option ignored its children and showed the item's label. v2 Option shows its children instead of the label, and reads a SelectItemText or SelectItemIndicator child as that part. Remove them to keep the v1 label. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [select-option-children] */}
    <C.Option item={item}>
      <Select.ItemText className="bold" />
    </C.Option>
  </>
)

// Near misses: one label first (children or a spread), a self-closing
// option, and an empty text patch
export const NearMiss = (props: any) => (
  <>
    <OptionGroup>
      <OptionGroupLabel>Fruit</OptionGroupLabel>
      <Option item={item} />
    </OptionGroup>
    <OptionGroup {...props}>
      <Select.ItemGroupLabel {...props} />
      <Option item={item} />
    </OptionGroup>
    <Option item={item} />
    <Option item={item}>
      <Select.ItemText />
    </Option>
  </>
)
