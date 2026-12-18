// Panda v2 has no clean key: `panda codegen --clean` replaces it, so it's
// removed whatever its value, in a config that's otherwise v2 already too
import { defineConfig } from '@pandacss/dev'

export default defineConfig({
  designSystem: '@cerberus-design/react',
  'clean': false,
  include: ['./src/**/*.{ts,tsx}'],
  clean: true,
  outdir: 'styled-system',
})
