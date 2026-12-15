import { BasicDemo } from './basic.demo'
import { BothAxesDemo } from './both.demo'
import { CustomDemo } from './custom.demo'
import { HorizontalDemo } from './horizontal.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UnstyledSlotDemo } from './unstyledSlot.demo'

export const DEMOS = {
  basic: { preview: <BasicDemo /> },
  horizontal: { preview: <HorizontalDemo /> },
  both: { preview: <BothAxesDemo /> },
  custom: { preview: <CustomDemo /> },
  unstyled: { preview: <UnstyledDemo /> },
  unstyledSlot: { preview: <UnstyledSlotDemo /> },
}
