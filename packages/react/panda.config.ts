import {
  CERBERUS_FACTORY_MODULES,
  cerberusFactoryPlugin,
  createCerberusConfig,
  createCerberusPreset,
} from '@cerberus/panda-preset'

export default createCerberusConfig({
  presets: [createCerberusPreset()],
  include: ['src/**/*.{ts,tsx}'],
  // Components import `cerberus` from the local system module
  plugins: [
    cerberusFactoryPlugin({
      modules: [...CERBERUS_FACTORY_MODULES, /(^|\/)system(\/index)?$/],
    }),
  ],
})
