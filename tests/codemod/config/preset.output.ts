import { createCerberusConfig } from '@cerberus/panda-preset'

export default createCerberusConfig({
  designSystem: '@cerberus-design/react',
  include: ['./app/**/*.{ts,tsx}'],
  exclude: [],
})
