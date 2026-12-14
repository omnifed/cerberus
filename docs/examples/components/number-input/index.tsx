import { BasicDemo } from './basic.demo'
import { CustomDemo } from './custom.demo'
import { ScrubberDemo } from './scrubber.demo'
import { SizesDemo } from './sizes.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UnstyledSlotDemo } from './unstyledSlot.demo'

export const DEMOS = {
  basic: { preview: <BasicDemo /> },
  sizes: { preview: <SizesDemo /> },
  scrubber: { preview: <ScrubberDemo /> },
  custom: { preview: <CustomDemo /> },
  unstyled: { preview: <UnstyledDemo /> },
  unstyledSlot: { preview: <UnstyledSlotDemo /> },
}
