import { Button, Group } from '@cerberus-design/react'

export function CustomDemo() {
  return (
    <Group
      layout="attached"
      bgColor="page.surface.200"
      padding="xs"
      rounded="md"
      transform="skewX(-10deg)"
      css={{
        '& > [data-scope=button]': { textTransform: 'uppercase' },
      }}
    >
      <Button usage="ghost">Day</Button>
      <Button usage="ghost">Week</Button>
      <Button usage="ghost">Month</Button>
    </Group>
  )
}
