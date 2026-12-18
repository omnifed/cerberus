// v1 code (it imports FieldParts), but a spread can pass children that v2
// would show once these are gone: flagged, not dropped
import {
  CircularProgress,
  Dialog,
  Field,
} from '@cerberus-design/react'

export const Spread = (props: object) => (
  <>
    {/* TODO(cerberus-v2): v1 CircularProgress ignored its children. v2 CircularProgress renders them after the label, and reads a Circle, CircleTrack, CircleRange, InfoGroup, ValueText or Label child as that part. Remove them to keep the v1 render, or use the label prop. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [circular-progress-children] */}
    <CircularProgress {...props} now={50}>
      Uploading
    </CircularProgress>
    {/* TODO(cerberus-v2): v1 DialogCloseIconTrigger always showed the close icon and ignored its children. v2 Dialog.CloseIconTrigger shows children instead of the icon, and the spread here can pass some: remove these children, and pass none in the spread, to keep the icon. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#dialog [dialog-close-icon-trigger-children] */}
    <Dialog.CloseIconTrigger {...props}>x</Dialog.CloseIconTrigger>
    {/* TODO(cerberus-v2): v1 FieldStatusIndicator always showed the invalid icon (or its fallback) and ignored its children. v2 Field.StatusIndicatorWithIcon shows children instead of the icon while the field is invalid, and the spread here can pass some: remove these children, and pass none in the spread, to keep the icon. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#field [field-status-indicator-children] */}
    <Field.StatusIndicatorWithIcon {...props}>!</Field.StatusIndicatorWithIcon>
  </>
)
