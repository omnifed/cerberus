// Canary run 3: v1 Option rendered item?.label in its item text and ignored
// its children; v2 Option renders non-part children in that same item text
// (select/item-with-indicator.tsx). Children that are the item's own label
// render what v1 did, so they aren't flagged.
import { For, Option, type SelectCollectionItem } from '@cerberus-design/react'

declare const item: SelectCollectionItem
declare const items: SelectCollectionItem[]

export const Label = () => <Option item={item}>{item.label}</Option>

export const OptionalLabel = () => <Option item={item}>{item?.label}</Option>

export const Mapped = () => (
  <For each={items}>
    {(entry, idx) => (
      <Option key={idx} item={entry}>
        {entry.label}
      </Option>
    )}
  </For>
)
