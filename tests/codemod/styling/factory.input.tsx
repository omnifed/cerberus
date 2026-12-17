import { cerberus, VStack } from 'styled-system/jsx'
import type { HTMLCerberusProps } from 'styled-system/jsx'

const Card = cerberus('div', { base: { p: 'md' } })

export function Page() {
  return (
    <VStack>
      <cerberus.section>
        <Card />
      </cerberus.section>
    </VStack>
  )
}

export { cerberus }
