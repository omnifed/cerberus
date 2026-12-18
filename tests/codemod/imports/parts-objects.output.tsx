import {
  Button,
  Dialog,
  Field,
  FileUpload,
  Notification,
  RadioGroup,
} from '@cerberus-design/react'

export function Parts() {
  return (
    <Dialog.Root>
      <Dialog.Title>Title</Dialog.Title>
      <Button>Save</Button>
      <Field.Root>
        <Field.Input />
        <Field.StatusIndicatorWithIcon />
      </Field.Root>
      <RadioGroup.Root>
        <RadioGroup.Item value="a" />
      </RadioGroup.Root>
      <Notification.Title>Saved</Notification.Title>
      {/* TODO(cerberus-v2): FileUploadParts.Content was removed. Use a div with className={fileUploader().label}. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces [file-upload-content-removed] */}
      <FileUpload.Content />
    </Dialog.Root>
  )
}

export const trigger = Dialog.Trigger
