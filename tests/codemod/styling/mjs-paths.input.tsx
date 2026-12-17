import { css } from '../styled-system/css/index.mjs'
import { cerberus } from 'styled-system/jsx/index.mjs'
export { token } from '@/styled-system/tokens/index.mjs'
export * from "./styled-system/patterns/index.mjs"

const recipes = require('styled-system/recipes/index.mjs')

export const turbopack = {
  resolveAlias: {
    'styled-system/jsx': './styled-system/jsx/index.mjs',
  },
}

// Not paths into styled-system: left alone
import config from './panda.config.mjs'
const note = 'styled-system/jsx/index.mjs is gone in v2, see the guide'
const shared = '../shared/styled-system-ish/index.mjs'

export const Box = () => <cerberus.div className={css({ p: 'md' })} />
