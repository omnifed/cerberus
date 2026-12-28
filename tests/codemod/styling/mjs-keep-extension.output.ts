// outExtension: 'mjs' in the config: the paths stay
import { css } from '../styled-system/css/index.mjs'

export const turbopack = {
  resolveAlias: {
    // TODO(cerberus-v2): Cerberus v2 files also import styled-system/css, styled-system/jsx/factory, styled-system/patterns, styled-system/recipes, which these aliases don't cover. Add one for each, as for the others: Turbopack finds no index.mjs through a styled-system/* alias. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#3-update-path-aliases [styled-system-alias]
    'styled-system/jsx': './styled-system/jsx/index.mjs',
  },
}
export const box = css({ p: 'md' })
