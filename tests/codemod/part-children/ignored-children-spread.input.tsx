// v1 code (it imports FieldParts), but a spread can pass children that v2
// would show once these are gone: flagged, not dropped
import {
  CircularProgress,
  DialogCloseIconTrigger,
  FieldParts,
} from '@cerberus-design/react'

export const Spread = (props: object) => (
  <>
    <CircularProgress {...props} now={50}>
      Uploading
    </CircularProgress>
    <DialogCloseIconTrigger {...props}>x</DialogCloseIconTrigger>
    <FieldParts.StatusIndicator {...props}>!</FieldParts.StatusIndicator>
  </>
)
