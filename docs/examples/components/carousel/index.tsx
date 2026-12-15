import { AutoplayDemo } from './autoplay.demo'
import { BasicDemo } from './basic.demo'
import { ControlledDemo } from './controlled.demo'
import { CustomDemo } from './custom.demo'
import { DynamicDemo } from './dynamic.demo'
import { IndicatorDemo } from './indicator.demo'
import { PauseOnHoverDemo } from './pauseOnHover.demo'
import { RootProviderDemo } from './rootProvider.demo'
import { ScrollToDemo } from './scrollTo.demo'
import { SlidesPerPageDemo } from './slidesPerPage.demo'
import { SpacingDemo } from './spacing.demo'
import { ThumbnailDemo } from './thumbnail.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UnstyledSlotDemo } from './unstyledSlot.demo'
import { VariableSizeDemo } from './variableSize.demo'
import { VerticalDemo } from './vertical.demo'

export const DEMOS = {
  basic: { preview: <BasicDemo /> },
  indicator: { preview: <IndicatorDemo /> },
  controlled: { preview: <ControlledDemo /> },
  rootProvider: { preview: <RootProviderDemo /> },
  autoplay: { preview: <AutoplayDemo /> },
  pauseOnHover: { preview: <PauseOnHoverDemo /> },
  thumbnail: { preview: <ThumbnailDemo /> },
  vertical: { preview: <VerticalDemo /> },
  dynamic: { preview: <DynamicDemo /> },
  scrollTo: { preview: <ScrollToDemo /> },
  slidesPerPage: { preview: <SlidesPerPageDemo /> },
  spacing: { preview: <SpacingDemo /> },
  variableSize: { preview: <VariableSizeDemo /> },
  custom: { preview: <CustomDemo /> },
  unstyled: { preview: <UnstyledDemo /> },
  unstyledSlot: { preview: <UnstyledSlotDemo /> },
}
