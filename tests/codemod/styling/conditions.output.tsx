import { css } from 'styled-system/css'
import { Box } from 'styled-system/jsx'

const card = css({
  bgColor: 'page.surface.initial',
  _themeCerberus: { bgColor: 'page.surface.100' },
  _themeAcheron: { color: 'page.text.100' },
  '_dark': { borderColor: 'page.border.200' },
  _light: { borderColor: 'page.border.100' },
  color: { base: 'page.text.initial', _system: 'page.text.100' },
})

export const Card = () => (
  <Box _dark={{ shadow: 'none' }} _themeElysium={{ rounded: 'md' }} className={card} />
)

export const tokens = { _themeOceanus: 1, _light: 2, darkMode: 3 }
