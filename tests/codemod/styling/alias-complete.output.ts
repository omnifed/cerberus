// Every folder Cerberus v2 imports: only the extension changes
export const turbopack = {
  resolveAlias: {
    'styled-system/css': './styled-system/css/index.js',
    'styled-system/jsx': './styled-system/jsx/index.js',
    'styled-system/jsx/factory': './styled-system/jsx/factory.js',
    'styled-system/patterns': './styled-system/patterns/index.js',
    'styled-system/recipes': './styled-system/recipes/index.js',
  },
}
export const done = {
  resolveAlias: {
    'styled-system/*': './styled-system/*',
    'styled-system/css': './styled-system/css/index.js',
  },
}
export const vite = {
  alias: {
    'styled-system': new URL('./styled-system', import.meta.url).pathname,
    'styled-system/css': './mocks/css.js',
  },
}
export const others = { alias: { '@': './src' }, resolveAlias }
