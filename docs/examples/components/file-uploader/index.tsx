import { BasicDemo } from './basic.demo'
import { CardsDemo } from './status.demo'
import { StatusCustomDemo } from './statusCustom.demo'
import { ErrorHandlingDemo } from './error.demo'
import { DisableDropDemo } from './disableDrop.demo'
import { PreventDropDemo } from './preventDrop.demo'
import { PreventDoubleOpenDemo } from './preventDoubleOpen.demo'
import { CustomDemo } from './custom.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UnstyledSlotDemo } from './unstyledSlot.demo'

export const DEMOS = {
  basic: { preview: <BasicDemo /> },
  status: { preview: <CardsDemo /> },
  statusCustom: { preview: <StatusCustomDemo /> },
  error: { preview: <ErrorHandlingDemo /> },
  disableDrop: { preview: <DisableDropDemo /> },
  preventDrop: { preview: <PreventDropDemo /> },
  preventDoubleOpen: { preview: <PreventDoubleOpenDemo /> },
  custom: { preview: <CustomDemo /> },
  unstyled: { preview: <UnstyledDemo /> },
  unstyledSlot: { preview: <UnstyledSlotDemo /> },
}
