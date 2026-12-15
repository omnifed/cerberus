import { BasicDemo } from './basic.demo'
import { CustomDemo } from './custom.demo'
import { RangeDemo } from './range.demo'
import { RangeDefaultValueDemo } from './rangeDefault.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UnstyledSlotDemo } from './unstyledSlot.demo'

export const DEMOS = {
  basic: { preview: <BasicDemo /> },
  range: { preview: <RangeDemo /> },
  custom: { preview: <CustomDemo /> },
  rangeDefault: { preview: <RangeDefaultValueDemo /> },
  unstyled: { preview: <UnstyledDemo /> },
  unstyledSlot: { preview: <UnstyledSlotDemo /> },
}
