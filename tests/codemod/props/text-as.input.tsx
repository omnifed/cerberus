import { Button, Text } from '@cerberus-design/react'

export function Hero({ level }: { level: 'h1' | 'h2' }) {
  return (
    <>
      <Text as="h1" textStyle="display-lg">
        Welcome
      </Text>
      <Text as={'p'} color="page.text.100" />
      <Text as={`h2`}>Template</Text>
      <Text as={level}>Dynamic</Text>
      <Text>Plain</Text>
      <Button>Go</Button>
    </>
  )
}
