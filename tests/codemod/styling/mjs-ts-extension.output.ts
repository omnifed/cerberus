// outExtension: 'ts': Panda writes .ts, not .js
// TODO(cerberus-v2): panda.config.ts sets outExtension: 'ts': point this path at the .ts file Panda v2 writes, and run panda codegen --clean before you start the app. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#regenerate-with---clean [mjs-path-extension]
import { css } from '../styled-system/css/index.mjs'

export const box = css({ p: 'md' })
