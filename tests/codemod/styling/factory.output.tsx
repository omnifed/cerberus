import { styled, VStack } from 'styled-system/jsx'
import type { HTMLStyledProps } from 'styled-system/jsx'

const Card = styled('div', { base: { p: 'md' } })

export function Page() {
  return (
    <VStack>
      <styled.section>
        <Card />
      </styled.section>
    </VStack>
  )
}

export { styled as cerberus }
