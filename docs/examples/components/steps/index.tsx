import { BasicDemo } from './basic.demo'
import { CustomDemo } from './custom.demo'
import { LinearDemo } from './linear.demo'
import { ProgressDemo } from './progress.demo'
import { SecondaryDemo } from './secondary.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UnstyledSlotDemo } from './unstyledSlot.demo'
import { VerticalDemo } from './vertical.demo'

export const DEMOS = {
  basic: {
    preview: <BasicDemo />,
  },
  vertical: {
    preview: <VerticalDemo />,
  },
  linear: {
    preview: <LinearDemo />,
  },
  progress: {
    preview: <ProgressDemo />,
  },
  secondary: {
    preview: <SecondaryDemo />,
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
