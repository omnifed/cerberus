import {
  createCerberusConfig,
  createCerberusPreset,
} from '@cerberus/panda-preset'

export default createCerberusConfig({
  clean: true,
  presets: [createCerberusPreset()],
  include: [
    './node_modules/@cerberus/react/dist/panda.buildinfo.json',
    './app/**/*.{ts,tsx}',
  ],
  exclude: [],
})
