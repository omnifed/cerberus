import { getTokenValue } from '@/lib/design-system'
import type { TokenPath } from '@/styled-system/types'
import { Box } from 'styled-system/jsx'

interface SpacingRowProps {
  value: string
}

export default function SpacingVisual(props: SpacingRowProps) {
  const width = getTokenValue(`spacing.${props.value}` as TokenPath)
  if (!width) return null
  return (
    <Box
      aria-hidden="true"
      bgColor="page.bg.200"
      h="8"
      rounded="md"
      // `full` is wider than the docs column, so cap it to its cell.
      style={{ width: props.value === 'full' ? `min(100%, ${width})` : width }}
    />
  )
}
