import { BarDemo } from './bar.demo'
import { BarSizeDemo } from './barSize.demo'
import { BarStateDemo } from './barState.demo'
import { BarUsageDemo } from './barUsage.demo'
import { CircularDemo } from './circular.demo'
import { CircularSizeDemo } from './circularSize.demo'
import { CustomDemo } from './custom.demo'
import { HideValueTextDemo } from './hideValueText.demo'
import { LabelDemo } from './label.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UnstyledSlotDemo } from './unstyledSlot.demo'

export const DEMOS = {
  bar: { preview: <BarDemo /> },
  barUsage: { preview: <BarUsageDemo /> },
  barSize: { preview: <BarSizeDemo /> },
  barState: { preview: <BarStateDemo /> },
  circular: { preview: <CircularDemo /> },
  circularSize: { preview: <CircularSizeDemo /> },
  hideValueText: { preview: <HideValueTextDemo /> },
  label: { preview: <LabelDemo /> },
  custom: { preview: <CustomDemo /> },
  unstyled: { preview: <UnstyledDemo /> },
  unstyledSlot: { preview: <UnstyledSlotDemo /> },
}
