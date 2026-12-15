import { BasicDemo } from './basic.demo'
import { GroupedDemo } from './grouped.demo'
import { NavDemo } from './nav.demo'
import { PositioningMenu } from './positioning.demo'
import { CustomDemo } from './custom.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UnstyledSlotDemo } from './unstyledSlot.demo'

export const DEMOS = {
  basic: { preview: <BasicDemo /> },
  grouped: { preview: <GroupedDemo /> },
  nav: { preview: <NavDemo /> },
  positioning: { preview: <PositioningMenu /> },
  custom: { preview: <CustomDemo /> },
  unstyled: { preview: <UnstyledDemo /> },
  unstyledSlot: { preview: <UnstyledSlotDemo /> },
}
