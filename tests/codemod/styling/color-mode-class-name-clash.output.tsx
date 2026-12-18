// cx is another library's: Panda's comes in under another name
import cx from 'clsx'
import { css, cx as pandaCx2 } from 'styled-system/css'

export const pandaCx = 1

export const Card = ({ active }: { active: boolean }) => (
  <div className={pandaCx2('dark', cx(css({ p: 4 }), active && 'active'))} />
)
