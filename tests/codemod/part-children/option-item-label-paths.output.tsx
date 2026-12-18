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
    {/* TODO(cerberus-v2): v1 Option ignored its children and showed the item's label. v2 Option shows its children instead of the label, and reads a SelectItemText or SelectItemIndicator child as that part. Remove them to keep the v1 label. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [select-option-children] */}
    <Option item={item}>{other.label}</Option>
    {/* TODO(cerberus-v2): v1 Option ignored its children and showed the item's label. v2 Option shows its children instead of the label, and reads a SelectItemText or SelectItemIndicator child as that part. Remove them to keep the v1 label. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [select-option-children] */}
    <Option item={item}>{item.value}</Option>
    {/* TODO(cerberus-v2): v1 Option ignored its children and showed the item's label. v2 Option shows its children instead of the label, and reads a SelectItemText or SelectItemIndicator child as that part. Remove them to keep the v1 label. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [select-option-children] */}
    <Option item={item}>{item.label} (default)</Option>
    {/* TODO(cerberus-v2): v1 Option ignored its children and showed the item's label. v2 Option shows its children instead of the label, and reads a SelectItemText or SelectItemIndicator child as that part. Remove them to keep the v1 label. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [select-option-children] */}
    <Option item={item} {...props}>
      {item.label}
    </Option>
    {/* TODO(cerberus-v2): v1 Option ignored its children and showed the item's label. v2 Option shows its children instead of the label, and reads a SelectItemText or SelectItemIndicator child as that part. Remove them to keep the v1 label. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [select-option-children] */}
    <Option item={props.rows.at(0)}>{props.rows.at(0)?.label}</Option>
    {/* TODO(cerberus-v2): v1 Option ignored its children and showed the item's label. v2 Option shows its children instead of the label, and reads a SelectItemText or SelectItemIndicator child as that part. Remove them to keep the v1 label. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [select-option-children] */}
    <Option item={item}>{item[`label`]}</Option>
    {/* TODO(cerberus-v2): v1 Option ignored its children and showed the item's label. v2 Option shows its children instead of the label, and reads a SelectItemText or SelectItemIndicator child as that part. Remove them to keep the v1 label. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [select-option-children] */}
    <Option item={item}>{'label'}</Option>
  </>
)
