import { Tag, type TagProps } from '@cerberus-design/react'

type Variant = { palette: TagProps['palette']; usage: TagProps['usage'] }

export const Palette = ({ palette, usage }: Variant) => (
  <>
    <Tag palette={palette} usage={usage}>Label</Tag>
    <Tag palette={palette} usage="outlined">Outlined is fine</Tag>
    <Tag palette={palette} onClick={() => {}}>Closable</Tag>
    <Tag palette="info">Literal is checked</Tag>
  </>
)

export const Gradient = ({ usage }: Variant) => (
  <>
    <Tag gradient="charon-light" usage={usage}>Label</Tag>
    <Tag gradient="charon-light" usage="outlined">Fine</Tag>
  </>
)
