import { BasicDemo } from './basic.demo'
import { CustomDemo } from './custom.demo'
import { IndicatorDemo } from './indicator.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UnstyledSlotDemo } from './unstyledSlot.demo'

export const DEMOS = {
  basic: {
    preview: <BasicDemo />,
  },
  indicator: {
    preview: <IndicatorDemo />,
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
