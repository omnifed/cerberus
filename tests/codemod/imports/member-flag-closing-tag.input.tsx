// Canary run 3: a flagged *Parts member was flagged at its opening tag and
// again at its closing tag, so 2 sites reported 4 flags, and the second TODO
// landed inside the element.
import { FileUploadParts } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

export const Upload = () => (
  <FileUploadParts.Root>
    <FileUploadParts.Dropzone>
      <FileUploadParts.Content>
        <FileUploadParts.Heading>Upload</FileUploadParts.Heading>
      </FileUploadParts.Content>
    </FileUploadParts.Dropzone>
  </FileUploadParts.Root>
)

export const Namespaced = () => (
  <C.FileUploadParts.Content>
    <C.FileUploadParts.Heading>Upload</C.FileUploadParts.Heading>
  </C.FileUploadParts.Content>
)
