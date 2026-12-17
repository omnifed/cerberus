// outExtension: 'mjs' in the config: the paths stay
import { css } from '../styled-system/css/index.mjs'

export const turbopack = {
  resolveAlias: {
    'styled-system/jsx': './styled-system/jsx/index.mjs',
  },
}
export const box = css({ p: 'md' })
