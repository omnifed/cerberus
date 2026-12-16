import { Button, SplitButton, Group } from '@cerberus-design/react'

export const Actions = () => (
  <Group>
    <Button shape="squared">Save</Button>
    <Button shape="squared" usage="outlined">Cancel</Button>
    <Button shape="rounded">Keep</Button>
    <Button.Group shape="default">Group shapes keep default</Button.Group>
    <SplitButton shape='squared' actionText="Run" />
    <button shape="default" />
  </Group>
)
