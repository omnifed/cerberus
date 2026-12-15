import { BasicDemo } from './basic.demo'
import { CustomDemo } from './custom.demo'
import { PendingDemo } from './pending.demo'
import { ShapeDemo } from './shape.demo'
import { SizeDemo } from './size.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UsageDemo } from './usage.demo'

export const DEMOS = {
  basic: { preview: <BasicDemo /> },
  pending: { preview: <PendingDemo /> },
  size: { preview: <SizeDemo /> },
  shape: { preview: <ShapeDemo /> },
  usage: { preview: <UsageDemo /> },
  custom: { preview: <CustomDemo /> },
  unstyled: { preview: <UnstyledDemo /> },
}
