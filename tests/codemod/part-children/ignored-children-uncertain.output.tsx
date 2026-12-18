// v2 has a CircularProgress, ProgressBar and Option too, so their children
// are dropped only in v1 code. Nothing here says which this is (no v1
// import, no package.json): flagged.
import { CircularProgress, Option, ProgressBar } from '@cerberus-design/react'
import type { SelectCollectionItem } from '@cerberus-design/react'

declare const item: SelectCollectionItem

export const Unknown = () => (
  <>
    {/* TODO(cerberus-v2): v1 CircularProgress ignored its children. v2 CircularProgress renders them after the label, and reads a Circle, CircleTrack, CircleRange, InfoGroup, ValueText or Label child as that part. Remove them to keep the v1 render, or use the label prop. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [circular-progress-children] */}
    <CircularProgress now={50}>Uploading</CircularProgress>
    {/* TODO(cerberus-v2): v1 ProgressBar ignored its children. v2 ProgressBar renders them after the bar, and reads a ProgressBar.Bar child as props for its bar. Remove them to keep the v1 render. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [progress-bar-children] */}
    <ProgressBar id="upload" now={50} children="50%" />
    {/* TODO(cerberus-v2): v1 Option ignored its children and showed the item's label. v2 Option shows its children instead of the label, and reads a SelectItemText or SelectItemIndicator child as that part. Remove them to keep the v1 label. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [select-option-children] */}
    <Option item={item}>Apple</Option>
  </>
)
