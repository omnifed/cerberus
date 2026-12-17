import { createCerberusConfig, createCerberusPreset } from '@cerberus/panda-preset'

export default createCerberusConfig({
  presets: [
    createCerberusPreset({
      sansFont: 'Inter, sans-serif',
    }),
  ],
  include: ['./src/**/*.tsx'],
})
