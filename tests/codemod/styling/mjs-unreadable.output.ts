// The config spreads a shared object last: its outExtension is unknown
export const webpack = {
  resolve: {
    // TODO(cerberus-v2): Panda v2 writes styled-system files as .js unless its config sets outExtension: 'mjs', but panda.config.ts doesn't set outExtension in a way the codemod can read. Point this path at the extension that config writes (./styled-system/css/index.js by default), and run panda codegen --clean before you start the app. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#regenerate-with---clean [mjs-path-unconfirmed]
    alias: { 'styled-system/css$': './styled-system/css/index.mjs' },
  },
}
