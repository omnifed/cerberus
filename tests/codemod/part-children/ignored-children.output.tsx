import { Dialog, Field } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 always showed its own icon; v2 shows these children instead, so they
// are dropped, with the icon import only they used
export const Children = () => (
  <>
    <Dialog.CloseIconTrigger />
    <Dialog.CloseIconTrigger />
    <Field.StatusIndicatorWithIcon />
    <C.Field.StatusIndicatorWithIcon fallback={<span />} />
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
