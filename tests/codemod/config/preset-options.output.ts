import { createCerberusConfig } from '@cerberus/panda-preset'

export default createCerberusConfig({
  // TODO(cerberus-v2): createCerberusPreset options were dropped: v2 has no preset options. Set the fonts with the --font-body and --font-mono variables. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#fonts [preset-options]
  designSystem: '@cerberus-design/react',
  include: ['./src/**/*.tsx'],
})
