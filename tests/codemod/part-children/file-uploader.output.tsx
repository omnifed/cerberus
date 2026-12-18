import { FileUpload, FileUploader, FileUploader as Uploader } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// With showPreview={false}: v1 rendered the label after the dropzone, v2
// moves it to the top
export const Label = () => (
  // TODO(cerberus-v2): With showPreview={false}, v1 FileUploader rendered its children after the dropzone, in their order. v2 FileUploader reads a direct Label, Dropzone, Icon, Heading, Description, ClearTrigger or HiddenInput child as that part: a label moves to the top, a clear trigger after the other children, and the others patch the built-in dropzone or input. Check the order and the dropzone. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [file-uploader-part-child]
  <FileUploader accept="image/*" showPreview={false}>
    <FileUpload.Label>Photos</FileUpload.Label>
    <ul />
  </FileUploader>
)

// A clear trigger before other children moves after them; namespace import
export const ClearFirst = () => (
  // TODO(cerberus-v2): With showPreview={false}, v1 FileUploader rendered its children after the dropzone, in their order. v2 FileUploader reads a direct Label, Dropzone, Icon, Heading, Description, ClearTrigger or HiddenInput child as that part: a label moves to the top, a clear trigger after the other children, and the others patch the built-in dropzone or input. Check the order and the dropzone. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [file-uploader-part-child]
  <C.FileUploader accept="image/*" showPreview={false}>
    <>
      <C.FileUpload.ClearTrigger>Clear</C.FileUpload.ClearTrigger>
    </>
    <ul />
  </C.FileUploader>
)

// v1 dropped children while it showed the preview: by default, with
// showPreview, with a value it can't read, or one a spread might set
export const Dropped = ({ preview, ...props }: any) => (
  <>
    {/* TODO(cerberus-v2): v1 FileUploader dropped its children unless showPreview was false. v2 FileUploader renders them after the file list, and reads part children as patches. Remove them to keep the v1 render, or set showPreview={false} if they replace the list. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [file-uploader-children] */}
    <FileUploader accept="image/*">
      <p>Max 5 MB</p>
    </FileUploader>
    {/* TODO(cerberus-v2): v1 FileUploader dropped its children unless showPreview was false. v2 FileUploader renders them after the file list, and reads part children as patches. Remove them to keep the v1 render, or set showPreview={false} if they replace the list. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [file-uploader-children] */}
    <Uploader accept="image/*" showPreview>
      <FileUpload.Label>Photos</FileUpload.Label>
    </Uploader>
    {/* TODO(cerberus-v2): v1 FileUploader dropped its children unless showPreview was false. v2 FileUploader renders them after the file list, and reads part children as patches. Remove them to keep the v1 render, or set showPreview={false} if they replace the list. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [file-uploader-children] */}
    <FileUploader accept="image/*" showPreview={preview}>
      <p>Max 5 MB</p>
    </FileUploader>
    {/* TODO(cerberus-v2): v1 FileUploader dropped its children unless showPreview was false. v2 FileUploader renders them after the file list, and reads part children as patches. Remove them to keep the v1 render, or set showPreview={false} if they replace the list. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [file-uploader-children] */}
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
      <FileUpload.HiddenInput />
    </FileUploader>
    <FileUploader accept="image/*" showPreview={false}>
      <ul />
    </FileUploader>
    <FileUploader accept="image/*" showPreview={false}>
      <ul />
      <FileUpload.ClearTrigger>Clear</FileUpload.ClearTrigger>
    </FileUploader>
  </>
)
