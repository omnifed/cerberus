import { defineConfig } from '@pandacss/dev'
import { createCerberusPreset as cerberusPreset } from '@cerberus/panda-preset'
import { presetAcheronTheme } from '@cerberus/preset-acheron-theme'

export default defineConfig({
  presets: [cerberusPreset(), presetAcheronTheme],
  jsxFactory: 'cerberus',
  include: ['./src/**/*.{js,jsx}', "./node_modules/@cerberus-design/react/dist/panda.buildinfo.json"],
  outdir: 'styled-system',
})
