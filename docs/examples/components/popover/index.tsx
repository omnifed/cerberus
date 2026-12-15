import { BasicDemo } from './basic.demo'
import { SlotsDemo } from './slots.demo'
import { SizesDemo } from './sizes.demo'
import { ArrowDemo } from './arrow.demo'
import { LazyDemo } from './lazy.demo'
import { PlacementDemo } from './placement.demo'
import { NestedDemo } from './nested.demo'
import { AnchorDemo } from './anchor.demo'
import { CustomDemo } from './custom.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UnstyledSlotDemo } from './unstyledSlot.demo'

export const DEMOS = {
  basic: {
    preview: <BasicDemo />,
  },
  slots: {
    preview: <SlotsDemo />,
  },
  sizes: {
    preview: <SizesDemo />,
  },
  arrow: {
    preview: <ArrowDemo />,
  },
  lazy: {
    preview: <LazyDemo />,
  },
  placement: {
    preview: <PlacementDemo />,
  },
  nested: {
    preview: <NestedDemo />,
  },
  anchor: {
    preview: <AnchorDemo />,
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
