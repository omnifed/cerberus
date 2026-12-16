import { defineConfig } from 'oxlint'

export default defineConfig({
  plugins: ['import', 'react', 'react-perf'],

  ignorePatterns: [
    'packages/tokens/src/data/**/*',
    'styled-system/**/*',
    '!styled-system/panda.config.ts',
    // Codemod fixtures are v1 code and exact expected output
    'tests/codemod/**/*.input.*',
    'tests/codemod/**/*.output.*',
  ],
})
