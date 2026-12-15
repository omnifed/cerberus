import { BasicDemo } from './basic.demo'
import { ClickableDemo } from './clickable.demo'
import { CustomDemo } from './custom.demo'
import { DecorationDemo } from './decoration.demo'
import { SizeDemo } from './size.demo'
import { StickyDemo } from './sticky.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UnstyledSlotDemo } from './unstyledSlot.demo'

export const DEMOS = {
  basic: { preview: <BasicDemo /> },
  size: { preview: <SizeDemo /> },
  decoration: { preview: <DecorationDemo /> },
  sticky: { preview: <StickyDemo /> },
  clickable: { preview: <ClickableDemo /> },
  custom: { preview: <CustomDemo /> },
  unstyled: { preview: <UnstyledDemo /> },
  unstyledSlot: { preview: <UnstyledSlotDemo /> },
}
