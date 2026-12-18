// cx isn't imported: it joins the file's import of styled-system/css
import { css, cx } from '@/styled-system/css'

export const Card = () => (
  <div className={cx('dark', css({ p: 4 }))} />
)
