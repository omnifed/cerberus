// cx isn't imported: it joins the file's import of styled-system/css
import { css } from '@/styled-system/css'

export const Card = () => (
  <div data-color-mode="dark" className={css({ p: 4 })} />
)
