import { FileUploader, FileStatus, processStatus, type FileStatusProps } from '@cerberus-design/react/file-upload'
export { FileStatusKey } from '@cerberus-design/react/file-upload'
import { FileStatusActions } from '@cerberus-design/react/file-upload'

export function Upload(props: FileStatusProps) {
  return <FileUploader>{processStatus.TODO}<FileStatus {...props} onClick={() => FileStatusActions.CANCEL} /></FileUploader>
}
