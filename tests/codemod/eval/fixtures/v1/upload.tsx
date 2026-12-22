import { FileUploadContent } from '@cerberus-design/react'
import { fileStatus } from 'styled-system/recipes'

export function UploadHint() {
  return (
    <FileUploadContent>
      <span>Drop files here</span>
    </FileUploadContent>
  )
}

export const doneStyles = fileStatus({ status: 'done' })
