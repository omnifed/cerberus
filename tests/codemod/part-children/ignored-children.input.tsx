import { Close, Warning } from '@carbon/icons-react'
import {
  DialogCloseIconTrigger,
  DialogCloseIconTrigger as CloseX,
  FieldParts,
  FieldStatusIndicator,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 always showed its own icon; v2 shows these children instead, so they
// are dropped, with the icon import only they used
export const Children = () => (
  <>
    <DialogCloseIconTrigger>
      <Close />
    </DialogCloseIconTrigger>
    <CloseX>Close</CloseX>
    <FieldStatusIndicator>
      <Warning />
    </FieldStatusIndicator>
    <C.FieldParts.StatusIndicator fallback={<span />}>
      <>!</>
    </C.FieldParts.StatusIndicator>
  </>
)

// v1 forced aria-hidden="true": the user's is dropped
export const AriaHidden = ({ hidden }: { hidden: boolean }) => (
  <>
    <FieldStatusIndicator aria-hidden={false} />
    <FieldParts.StatusIndicator aria-hidden={hidden} />
  </>
)

// Near misses: self-closing, and aria-hidden that matches v1
export const NearMiss = () => (
  <>
    <DialogCloseIconTrigger />
    <C.DialogCloseIconTrigger className="close" />
    <FieldStatusIndicator aria-hidden="true" fallback={<span />} />
    <FieldParts.StatusIndicator aria-hidden />
  </>
)
