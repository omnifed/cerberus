import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  turbopack: {
    resolveAlias: {
      canvas: './empty.ts',
      'styled-system/*': './styled-system/*',
    },
  },
}
export const moved = {
  resolveAlias: { "styled-system/*": "../ui/styled-system/*" },
}
export const wholeFolder = {
  resolveAlias: { 'styled-system/*': './styled-system/*' },
}
export default nextConfig
