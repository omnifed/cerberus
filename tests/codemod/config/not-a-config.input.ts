import { createCerberusPreset } from './my-preset'

export const config = makeConfig({
  presets: [createCerberusPreset()],
  jsxFactory: 'cerberus',
})
