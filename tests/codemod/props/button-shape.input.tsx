import { Button, SplitButton, Group } from '@cerberus-design/react'

export const Actions = () => (
  <Group>
    <Button shape="default">Save</Button>
    <Button shape={'default'} usage="outlined">Cancel</Button>
    <Button shape="rounded">Keep</Button>
    <Button.Group shape="default">Group shapes keep default</Button.Group>
    <SplitButton shape='default' actionText="Run" />
    <button shape="default" />
  </Group>
)
