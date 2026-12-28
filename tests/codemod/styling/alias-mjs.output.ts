export const turbopack = {
  resolveAlias: {
    // TODO(cerberus-v2): Cerberus v2 files also import styled-system/jsx/factory, which these aliases don't cover. Add one for each, as for the others: Turbopack finds no index.mjs through a styled-system/* alias. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#3-update-path-aliases [styled-system-alias]
    'styled-system/css': './styled-system/css/index.mjs',
    'styled-system/jsx': './styled-system/jsx/index.mjs',
    'styled-system/recipes': './styled-system/recipes/index.mjs',
    'styled-system/patterns': './styled-system/patterns/index.mjs',
  },
}
