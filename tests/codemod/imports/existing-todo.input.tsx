// TODO(cerberus-v2): FileUploadContent was removed. Use a div with className={fileUploader().label}. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces [file-upload-content-removed]
import { FileUploadContent } from '@cerberus-design/react'

export function Upload() {
  return (
    <div>
      {/* TODO(cerberus-v2): FileUploadContent was removed. Use a div with className={fileUploader().label}. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces [file-upload-content-removed] */}
      <FileUploadContent>Drop files</FileUploadContent>
    </div>
  )
}
