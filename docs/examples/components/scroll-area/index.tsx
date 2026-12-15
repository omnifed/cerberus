import { BasicDemo } from './basic.demo'
import { BothAxesDemo } from './both.demo'
import { CustomDemo } from './custom.demo'
import { HorizontalDemo } from './horizontal.demo'

export const DEMOS = {
  basic: { preview: <BasicDemo /> },
  horizontal: { preview: <HorizontalDemo /> },
  both: { preview: <BothAxesDemo /> },
  custom: { preview: <CustomDemo /> },
}
