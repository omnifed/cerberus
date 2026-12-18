import { Tag, type TagProps } from '@cerberus-design/react'

type Variant = { palette: TagProps['palette']; usage: TagProps['usage'] }

export const Palette = ({ palette, usage }: Variant) => (
  <>
    {/* TODO(cerberus-v2): Tag palette isn't a literal: filled tags have no secondaryAction palette in v2, so check it can't be. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [tag-palette-dynamic] */}
    <Tag palette={palette} usage={usage}>Label</Tag>
    <Tag palette={palette} usage="outlined">Outlined is fine</Tag>
    {/* TODO(cerberus-v2): Tag palette isn't a literal: closable tags (with onClick) take only action, secondaryAction or danger in v2. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [tag-palette-dynamic] */}
    <Tag palette={palette} onClick={() => {}}>Closable</Tag>
    <Tag palette="info">Literal is checked</Tag>
  </>
)

export const Gradient = ({ usage }: Variant) => (
  <>
    {/* TODO(cerberus-v2): Gradient tags take only usage="outlined" in v2, and this usage isn't a literal: check it. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [tag-gradient-usage] */}
    <Tag gradient="charon-light" usage={usage}>Label</Tag>
    <Tag gradient="charon-light" usage="outlined">Fine</Tag>
  </>
)
