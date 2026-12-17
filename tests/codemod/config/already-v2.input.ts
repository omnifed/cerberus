import { createCerberusConfig } from '@cerberus/panda-preset'

export default createCerberusConfig({
  designSystem: '@cerberus-design/react',
  jsxFactory: 'styled',
  include: ['./app/**/*.{ts,tsx}'],
})
