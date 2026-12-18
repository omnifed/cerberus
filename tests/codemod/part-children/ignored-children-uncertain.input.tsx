// v2 has a CircularProgress, ProgressBar and Option too, so their children
// are dropped only in v1 code. Nothing here says which this is (no v1
// import, no package.json): flagged.
import { CircularProgress, Option, ProgressBar } from '@cerberus-design/react'
import type { SelectCollectionItem } from '@cerberus-design/react'

declare const item: SelectCollectionItem

export const Unknown = () => (
  <>
    <CircularProgress now={50}>Uploading</CircularProgress>
    <ProgressBar id="upload" now={50} children="50%" />
    <Option item={item}>Apple</Option>
  </>
)
