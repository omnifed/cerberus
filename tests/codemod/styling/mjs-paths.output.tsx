import { css } from '../styled-system/css/index.js'
import { styled } from 'styled-system/jsx/index.js'
export { token } from '@/styled-system/tokens/index.js'
export * from "./styled-system/patterns/index.js"

const recipes = require('styled-system/recipes/index.js')

export const turbopack = {
  resolveAlias: {
    'styled-system/jsx': './styled-system/jsx/index.js',
  },
}

// Not paths into styled-system: left alone
import config from './panda.config.mjs'
const note = 'styled-system/jsx/index.mjs is gone in v2, see the guide'
const shared = '../shared/styled-system-ish/index.mjs'

export const Box = () => <styled.div className={css({ p: 'md' })} />
