import { createCerberusConfig } from '@cerberus/panda-preset'

const factory = process.env.PANDA_FACTORY

export default createCerberusConfig({
  jsxFactory: factory,
})
