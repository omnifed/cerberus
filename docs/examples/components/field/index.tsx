import { AutocompleteDemo } from './autocomplete.demo'
import { BasicDemo } from './basic.demo'
import { CustomDemo } from './custom.demo'
import { HiddenLabelDemo } from './hiddenLabel.demo'
import { SearchDemo } from './search.demo'
import { SizeDemo } from './size.demo'
import { UnstyledDemo } from './unstyled.demo'
import { UnstyledSlotDemo } from './unstyledSlot.demo'

export const DEMOS = {
  basic: { preview: <BasicDemo /> },
  hiddenLabel: { preview: <HiddenLabelDemo /> },
  custom: { preview: <CustomDemo /> },
  search: { preview: <SearchDemo /> },
  autocomplete: { preview: <AutocompleteDemo /> },
  size: { preview: <SizeDemo /> },
  unstyled: { preview: <UnstyledDemo /> },
  unstyledSlot: { preview: <UnstyledSlotDemo /> },
}
