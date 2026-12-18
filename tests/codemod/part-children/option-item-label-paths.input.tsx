// Which children of v1 Option render the label v1 rendered. The same
// item, read through any value-preserving path, does; anything else still
// changes the render.
import { Option, type SelectCollectionItem } from '@cerberus-design/react'

declare const item: SelectCollectionItem
declare const other: SelectCollectionItem
declare const props: { item: SelectCollectionItem; rows: SelectCollectionItem[] }

// The same label
export const Same = () => (
  <>
    <Option item={props.item}>{props.item['label']}</Option>
    <Option item={props.rows[0]}>{props.rows[0]!.label}</Option>
    <Option item={item as SelectCollectionItem}>{item.label}</Option>
    <Option {...props} item={item}>
      {item.label}
    </Option>
  </>
)

// Another item's label, another field, more children, a spread that can
// set another item, or an item that isn't a plain path
export const Differs = () => (
  <>
    <Option item={item}>{other.label}</Option>
    <Option item={item}>{item.value}</Option>
    <Option item={item}>{item.label} (default)</Option>
    <Option item={item} {...props}>
      {item.label}
    </Option>
    <Option item={props.rows.at(0)}>{props.rows.at(0)?.label}</Option>
    <Option item={item}>{item[`label`]}</Option>
    <Option item={item}>{'label'}</Option>
  </>
)
