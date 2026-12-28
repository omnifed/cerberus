import path from 'node:path'

// webpack and Vite need an absolute path, which each app writes its own way
export const webpack = {
  // TODO(cerberus-v2): Cerberus v2 files also import styled-system/jsx, styled-system/jsx/factory, styled-system/patterns, styled-system/recipes, which these aliases don't cover. Use one alias for the whole folder: 'styled-system' and its absolute path. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#3-update-path-aliases [styled-system-alias]
  alias: { 'styled-system/css$': path.resolve('styled-system/css') },
}
// Two folders
export const turbopack = {
  resolveAlias: {
    // TODO(cerberus-v2): Cerberus v2 files also import styled-system/jsx/factory, styled-system/patterns, styled-system/recipes, which these aliases don't cover. Use one alias for the whole folder: 'styled-system/*': './styled-system/*', with the path of your folder. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#3-update-path-aliases [styled-system-alias]
    'styled-system/css': './a/styled-system/css',
    'styled-system/jsx': './b/styled-system/jsx',
  },
}
