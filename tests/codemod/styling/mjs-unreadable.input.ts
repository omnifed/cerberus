// The config spreads a shared object last: its outExtension is unknown
export const webpack = {
  resolve: {
    alias: { 'styled-system/css$': './styled-system/css/index.mjs' },
  },
}
