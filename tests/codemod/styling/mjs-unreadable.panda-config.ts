import { defineConfig } from '@pandacss/dev'
import { shared } from '../../panda.shared'

// shared can set outExtension after anything written before it
export default defineConfig({
  outExtension: 'js',
  ...shared,
})
