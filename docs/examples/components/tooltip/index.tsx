import { BasicDemo } from './basic.demo'
import { CustomDemo } from './custom.demo'
import { PositionDemo } from './position.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UnstyledSlotDemo } from './unstyledSlot.demo'

export const DEMOS = {
  basic: {
    preview: <BasicDemo />,
  },
  position: {
    preview: <PositionDemo />,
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
