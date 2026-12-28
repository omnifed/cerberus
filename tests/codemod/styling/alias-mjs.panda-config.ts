import { createCerberusConfig } from '@cerberus/panda-preset'

// v1 already wrote .mjs on purpose: Panda v2 keeps writing .mjs
export default createCerberusConfig({
  outExtension: 'mjs',
  include: ['./src/**/*.{ts,tsx}'],
})
