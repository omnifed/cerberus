import { createCerberusConfig } from '@cerberus/panda-preset'

export default createCerberusConfig({
  clean: true,
  designSystem: '@cerberus-design/react',
  include: ['./app/**/*.{ts,tsx}'],
  exclude: [],
})
