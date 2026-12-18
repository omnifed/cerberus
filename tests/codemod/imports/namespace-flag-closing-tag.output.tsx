// A removed export reached through a namespace import is flagged once, at
// its opening tag, not again at its closing tag
import * as C from '@cerberus-design/react'

export const Upload = () => (
  // TODO(cerberus-v2): FileUploadContent was removed. Use a div with className={fileUploader().label}. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces [file-upload-content-removed]
  <C.FileUploadContent>
    <C.FileUpload.Heading>Upload</C.FileUpload.Heading>
  </C.FileUploadContent>
)
