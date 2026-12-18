import {
  FileUploadClearTrigger,
  FileUploadLabel,
  FileUploadParts,
  FileUploader,
  FileUploader as Uploader,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// With showPreview={false}: v1 rendered the label after the dropzone, v2
// moves it to the top
export const Label = () => (
  <FileUploader accept="image/*" showPreview={false}>
    <FileUploadLabel>Photos</FileUploadLabel>
    <ul />
  </FileUploader>
)

// A clear trigger before other children moves after them; namespace import
export const ClearFirst = () => (
  <C.FileUploader accept="image/*" showPreview={false}>
    <>
      <C.FileUploadParts.ClearTrigger>Clear</C.FileUploadParts.ClearTrigger>
    </>
    <ul />
  </C.FileUploader>
)

// v1 dropped children while it showed the preview: by default or with
// showPreview, they're dropped. With a value it can't read, or one a spread
// might set, they're flagged
export const Dropped = ({ preview, ...props }: any) => (
  <>
    <FileUploader accept="image/*">
      <p>Max 5 MB</p>
    </FileUploader>
    <Uploader accept="image/*" showPreview>
      <FileUploadParts.Label>Photos</FileUploadParts.Label>
    </Uploader>
    <FileUploader accept="image/*" showPreview={preview}>
      <p>Max 5 MB</p>
    </FileUploader>
    <FileUploader {...props}>
      <p>Max 5 MB</p>
    </FileUploader>
  </>
)

// Near misses: no children, an empty patch v1 dropped and v2 doesn't change,
// other children with showPreview={false}, and a clear trigger that's
// already last
export const NearMiss = () => (
  <>
    <FileUploader accept="image/*" />
    <FileUploader accept="image/*">
      <FileUploadParts.HiddenInput />
    </FileUploader>
    <FileUploader accept="image/*" showPreview={false}>
      <ul />
    </FileUploader>
    <FileUploader accept="image/*" showPreview={false}>
      <ul />
      <FileUploadClearTrigger>Clear</FileUploadClearTrigger>
    </FileUploader>
  </>
)
