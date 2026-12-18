// Canary run 3: a flagged *Parts member was flagged at its opening tag and
// again at its closing tag, so 2 sites reported 4 flags, and the second TODO
// landed inside the element.
import { FileUpload } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

export const Upload = () => (
  <FileUpload.Root>
    <FileUpload.Dropzone>
      {/* TODO(cerberus-v2): FileUploadParts.Content was removed. Use a div with className={fileUploader().label}. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces [file-upload-content-removed] */}
      <FileUpload.Content>
        <FileUpload.Heading>Upload</FileUpload.Heading>
      </FileUpload.Content>
    </FileUpload.Dropzone>
  </FileUpload.Root>
)

export const Namespaced = () => (
  // TODO(cerberus-v2): FileUploadParts.Content was removed. Use a div with className={fileUploader().label}. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces [file-upload-content-removed]
  <C.FileUpload.Content>
    <C.FileUpload.Heading>Upload</C.FileUpload.Heading>
  </C.FileUpload.Content>
)
