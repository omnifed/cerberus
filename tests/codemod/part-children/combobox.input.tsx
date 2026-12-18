import {
  ComboItemGroup,
  ComboItemWithIndicator,
  Combobox,
  ComboboxItemGroupLabel,
  ComboboxItemIndicator,
  ComboboxLabel,
  ComboboxParts,
  ComboboxStartIcon as StartIcon,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

declare const collection: any
declare const item: any

// v1 rendered the label in the dropdown; v2 moves it above the control
export const Label = () => (
  <Combobox collection={collection}>
    <ComboboxLabel>Fruit</ComboboxLabel>
    <ComboItemWithIndicator item={item}>Apple</ComboItemWithIndicator>
  </Combobox>
)

// An aliased start icon, self-closing, in a fragment, with a spread
export const Icon = (props: any) => (
  <Combobox collection={collection} {...props}>
    <>
      <StartIcon />
    </>
  </Combobox>
)

// A namespace import, and a `*Parts` positioner with children
export const Positioned = () => (
  <C.Combobox collection={collection}>
    <ComboboxParts.Positioner>
      <C.ComboItemWithIndicator item={item}>Apple</C.ComboItemWithIndicator>
    </ComboboxParts.Positioner>
  </C.Combobox>
)

// v1 ComboItemGroup rendered its own label and this one
export const GroupLabel = () => (
  <ComboItemGroup label="Fruit">
    <ComboboxItemGroupLabel>Fruit</ComboboxItemGroupLabel>
    <ComboItemWithIndicator item={item}>Apple</ComboItemWithIndicator>
  </ComboItemGroup>
)

// v1 ComboItemWithIndicator rendered its own indicator and this one
export const Indicator = () => (
  <C.ComboItemWithIndicator item={item}>
    <C.ComboboxParts.ItemIndicator>✓</C.ComboboxParts.ItemIndicator>
    Apple
  </C.ComboItemWithIndicator>
)

// Near misses: items, groups with a label prop, and nested parts
export const NearMiss = () => (
  <Combobox collection={collection} label="Fruit">
    <ComboItemGroup label="Fruit">
      <ComboItemWithIndicator item={item}>
        <span>
          <ComboboxItemIndicator />
        </span>
        Apple
      </ComboItemWithIndicator>
    </ComboItemGroup>
  </Combobox>
)
