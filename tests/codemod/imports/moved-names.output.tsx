import { FileUploader } from '@cerberus-design/react/file-upload'
import { FileStatus, processStatus, type FileStatusProps } from '@cerberus-design/react/file-status'
export { FileStatusKey } from '@cerberus-design/react/file-status'
import { FileStatusActions } from '@cerberus-design/react/file-status'

export function Upload(props: FileStatusProps) {
  // TODO(cerberus-v2): v1 FileUploader dropped its children unless showPreview was false. v2 FileUploader renders them after the file list, and reads part children as patches. Remove them to keep the v1 render, or set showPreview={false} if they replace the list. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [file-uploader-children]
  return <FileUploader>{processStatus.TODO}<FileStatus {...props} onClick={() => FileStatusActions.CANCEL} /></FileUploader>
}
