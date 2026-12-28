// Every folder Cerberus v2 imports: only the extension changes
export const turbopack = {
  resolveAlias: {
    'styled-system/css': './styled-system/css/index.mjs',
    'styled-system/jsx': './styled-system/jsx/index.mjs',
    'styled-system/jsx/factory': './styled-system/jsx/factory.mjs',
    'styled-system/patterns': './styled-system/patterns/index.mjs',
    'styled-system/recipes': './styled-system/recipes/index.mjs',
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
