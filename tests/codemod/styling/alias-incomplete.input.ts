import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  turbopack: {
    resolveAlias: {
      canvas: './empty.ts',
      'styled-system/css': './styled-system/css/index.mjs',
      'styled-system/jsx': './styled-system/jsx/index.mjs',
    },
  },
}
export const moved = {
  resolveAlias: { "styled-system/jsx/factory": "../ui/styled-system/jsx/factory.mjs" },
}
export const wholeFolder = {
  resolveAlias: { 'styled-system': './styled-system' },
}
export default nextConfig
