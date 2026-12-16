import {
  ButtonParts,
  DialogParts,
  FieldParts,
  FileUploadParts,
  NotificationParts,
  RadioParts,
} from '@cerberus-design/react'

export function Parts() {
  return (
    <DialogParts.Root>
      <DialogParts.Heading>Title</DialogParts.Heading>
      <ButtonParts.Root>Save</ButtonParts.Root>
      <FieldParts.Root>
        <FieldParts.Input />
        <FieldParts.StatusIndicator />
      </FieldParts.Root>
      <RadioParts.Root>
        <RadioParts.Item value="a" />
      </RadioParts.Root>
      <NotificationParts.Heading>Saved</NotificationParts.Heading>
      <FileUploadParts.Content />
    </DialogParts.Root>
  )
}

export const trigger = DialogParts.Trigger
