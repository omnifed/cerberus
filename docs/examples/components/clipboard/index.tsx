import { BasicDemo } from './basic.demo'
import { ButtonDemo } from './button.demo'
import { CustomDemo } from './custom.demo'
import { InputDemo } from './input.demo'
import { StoreDemo } from './store.demo'

export const DEMOS = {
  basic: {
    preview: <BasicDemo />,
  },
  button: {
    preview: <ButtonDemo />,
  },
  input: {
    preview: <InputDemo />,
  },
  store: {
    preview: <StoreDemo />,
  },
  custom: {
    preview: <CustomDemo />,
  },
}
