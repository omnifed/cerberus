import { FileUploader } from '@cerberus-design/react/file-upload'
import { FileStatus, processStatus, type FileStatusProps } from '@cerberus-design/react/file-status'
export { FileStatusKey } from '@cerberus-design/react/file-status'
import { FileStatusActions } from '@cerberus-design/react/file-status'

export function Upload(props: FileStatusProps) {
  return <FileUploader>{processStatus.TODO}<FileStatus {...props} onClick={() => FileStatusActions.CANCEL} /></FileUploader>
}
