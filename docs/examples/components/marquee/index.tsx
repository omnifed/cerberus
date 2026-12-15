import { BasicDemo } from './basic.demo'
import { CustomDemo } from './custom.demo'
import { EdgesDemo } from './edges.demo'
import { FiniteDemo } from './finite.demo'
import { PauseDemo } from './pause.demo'
import { ReverseDemo } from './reverse.demo'
import { SideDemo } from './side.demo'
import { SpacingDemo } from './spacing.demo'
import { SpeedDemo } from './speed.demo'
import { StoreDemo } from './store.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UnstyledSlotDemo } from './unstyledSlot.demo'

export const DEMOS = {
  basic: {
    preview: <BasicDemo />,
  },
  spacing: {
    preview: <SpacingDemo />,
  },
  reverse: {
    preview: <ReverseDemo />,
  },
  side: {
    preview: <SideDemo />,
  },
  speed: {
    preview: <SpeedDemo />,
  },
  edges: {
    preview: <EdgesDemo />,
  },
  pause: {
    preview: <PauseDemo />,
  },
  store: {
    preview: <StoreDemo />,
  },
  finite: {
    preview: <FiniteDemo />,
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
  vars: {
    preview: null,
  },
}
