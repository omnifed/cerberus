import { Close, Warning } from '@carbon/icons-react'
import { Dialog, Field } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 always showed its own icon; v2 shows these children instead
export const Children = () => (
  <>
    {/* TODO(cerberus-v2): v1 DialogCloseIconTrigger always showed the close icon and ignored these children. v2 Dialog.CloseIconTrigger shows them instead of the icon: remove them to keep the icon. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#dialog [dialog-close-icon-trigger-children] */}
    <Dialog.CloseIconTrigger>
      <Close />
    </Dialog.CloseIconTrigger>
    {/* TODO(cerberus-v2): v1 DialogCloseIconTrigger always showed the close icon and ignored these children. v2 Dialog.CloseIconTrigger shows them instead of the icon: remove them to keep the icon. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#dialog [dialog-close-icon-trigger-children] */}
    <Dialog.CloseIconTrigger>Close</Dialog.CloseIconTrigger>
    {/* TODO(cerberus-v2): v1 FieldStatusIndicator always showed the invalid icon (or its fallback) and ignored these children. v2 Field.StatusIndicatorWithIcon shows them instead of the icon while the field is invalid: remove them to keep the icon. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#field [field-status-indicator-children] */}
    <Field.StatusIndicatorWithIcon>
      <Warning />
    </Field.StatusIndicatorWithIcon>
    {/* TODO(cerberus-v2): v1 FieldStatusIndicator always showed the invalid icon (or its fallback) and ignored these children. v2 Field.StatusIndicatorWithIcon shows them instead of the icon while the field is invalid: remove them to keep the icon. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#field [field-status-indicator-children] */}
    <C.Field.StatusIndicatorWithIcon fallback={<span />}>
      <>!</>
    </C.Field.StatusIndicatorWithIcon>
  </>
)

// v1 forced aria-hidden="true": the user's is dropped
export const AriaHidden = ({ hidden }: { hidden: boolean }) => (
  <>
    <Field.StatusIndicatorWithIcon />
    <Field.StatusIndicatorWithIcon />
  </>
)

// Near misses: self-closing, and aria-hidden that matches v1
export const NearMiss = () => (
  <>
    <Dialog.CloseIconTrigger />
    <C.Dialog.CloseIconTrigger className="close" />
    <Field.StatusIndicatorWithIcon aria-hidden="true" fallback={<span />} />
    <Field.StatusIndicatorWithIcon aria-hidden />
  </>
)
