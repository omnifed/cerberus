import { defineConfig } from '@pandacss/dev'

// Writes ./panda, so it doesn't generate the styled-system this file imports
export default defineConfig({
  outdir: 'panda',
})
