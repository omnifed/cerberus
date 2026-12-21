import { Tag } from '@cerberus-design/react'

// v1 closable tags rendered page as secondaryAction (#2929)
export const Tags = ({ close }: { close: () => void }) => (
  <>
    <Tag onClick={close} palette="secondaryAction">Page</Tag>
    <Tag onClick={close} palette="secondaryAction" usage="outlined">
      Page, braces
    </Tag>
    <Tag
      palette="secondaryAction"
      onClick={close}
    >
      Multi-line
    </Tag>
    <Tag palette="page">Filled page is unchanged</Tag>
    <Tag onClick={close} palette="danger">Danger is unchanged</Tag>
  </>
)
