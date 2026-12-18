// cx is another library's: Panda's comes in under another name
import cx from 'clsx'
import { css } from 'styled-system/css'

export const pandaCx = 1

export const Card = ({ active }: { active: boolean }) => (
  <div
    className={cx(css({ p: 4 }), active && 'active')}
    data-color-mode="dark"
  />
)
