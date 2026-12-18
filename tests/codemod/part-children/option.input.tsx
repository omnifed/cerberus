import {
  Option,
  OptionGroup,
  OptionGroupLabel,
  OptionGroupLabel as GroupLabel,
  SelectItemText,
  SelectParts,
  type SelectCollectionItem,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

declare const item: SelectCollectionItem

// v1 rendered the label where it was; v2 moves it to the top
export const LabelLast = () => (
  <OptionGroup>
    <Option item={item} />
    <OptionGroupLabel>Fruit</OptionGroupLabel>
  </OptionGroup>
)

// Two labels, one aliased, through a fragment: v2 merges them into one
export const TwoLabels = () => (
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
  <C.OptionGroup>
    <C.SelectParts.ItemGroupLabel />
    <C.Option item={item} />
  </C.OptionGroup>
)

// v1 Option ignored its children and showed item.label: they are dropped
export const OptionChildren = () => (
  <>
    <Option item={item}>Apple</Option>
    <C.Option item={item}>
      <SelectItemText className="bold" />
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
      <SelectParts.ItemGroupLabel {...props} />
      <Option item={item} />
    </OptionGroup>
    <Option item={item} />
    <Option item={item}>
      <SelectItemText />
    </Option>
  </>
)
