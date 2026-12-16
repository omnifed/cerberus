import { css } from 'styled-system/css'
import { Box } from 'styled-system/jsx'

const card = css({
  bgColor: 'page.surface.initial',
  _cerberusTheme: { bgColor: 'page.surface.100' },
  _acheronTheme: { color: 'page.text.100' },
  '_darkMode': { borderColor: 'page.border.200' },
  _lightMode: { borderColor: 'page.border.100' },
  color: { base: 'page.text.initial', _systemMode: 'page.text.100' },
})

export const Card = () => (
  <Box _darkMode={{ shadow: 'none' }} _elysiumTheme={{ rounded: 'md' }} className={card} />
)

export const tokens = { _oceanusTheme: 1, _light: 2, darkMode: 3 }
