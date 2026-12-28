import path from 'node:path'

// webpack and Vite need an absolute path, which each app writes its own way
export const webpack = {
  alias: { 'styled-system/css$': path.resolve('styled-system/css') },
}
// Two folders
export const turbopack = {
  resolveAlias: {
    'styled-system/css': './a/styled-system/css',
    'styled-system/jsx': './b/styled-system/jsx',
  },
}
