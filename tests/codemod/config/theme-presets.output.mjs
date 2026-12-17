import { defineConfig } from '@pandacss/dev'
import { presetAcheronTheme } from '@cerberus/preset-acheron-theme'

export default defineConfig({
  designSystem: '@cerberus-design/react',
  presets: [presetAcheronTheme],
  include: ['./src/**/*.{js,jsx}'],
  outdir: 'styled-system',
})
