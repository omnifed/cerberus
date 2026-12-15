import { BasicDemo } from './basic.demo'
import { CustomDemo } from './custom.demo'
import { IndeterminateDemo } from './indeterminate.demo'
import { SizeDemo } from './size.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UnstyledSlotDemo } from './unstyledSlot.demo'

export const DEMOS = {
  basic: {
    preview: <BasicDemo />,
  },
  indeterminate: {
    preview: <IndeterminateDemo />,
  },
  size: {
    preview: <SizeDemo />,
  },
  custom: {
    preview: <CustomDemo />,
  },
  unstyled: {
    preview: <UnstyledDemo />,
  },
  unstyledSlot: {
    preview: <UnstyledSlotDemo />,
  },
}
