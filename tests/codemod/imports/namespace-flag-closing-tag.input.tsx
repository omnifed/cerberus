// A removed export reached through a namespace import is flagged once, at
// its opening tag, not again at its closing tag
import * as C from '@cerberus-design/react'

export const Upload = () => (
  <C.FileUploadContent>
    <C.FileUploadParts.Heading>Upload</C.FileUploadParts.Heading>
  </C.FileUploadContent>
)
