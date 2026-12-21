import { Tag } from '@cerberus-design/react'

// v1 closable tags rendered page as secondaryAction (#2929)
export const Tags = ({ close }: { close: () => void }) => (
  <>
    {/* TODO(cerberus-v2): v1 rendered a closable page Tag as secondaryAction; v2 has a neutral page closable tag. Use palette="secondaryAction" to keep the v1 look. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [tag-closable-palette] */}
    <Tag onClick={close} palette="page">Page</Tag>
    {/* TODO(cerberus-v2): v1 rendered a closable page Tag as secondaryAction; v2 has a neutral page closable tag. Use palette="secondaryAction" to keep the v1 look. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [tag-closable-palette] */}
    <Tag onClick={close} palette={'page'} usage="outlined">
      Page, braces
    </Tag>
    {/* TODO(cerberus-v2): v1 rendered a closable page Tag as secondaryAction; v2 has a neutral page closable tag. Use palette="secondaryAction" to keep the v1 look. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [tag-closable-palette] */}
    <Tag
      palette="page"
      onClick={close}
    >
      Multi-line
    </Tag>
    <Tag palette="page">Filled page is unchanged</Tag>
    <Tag onClick={close} palette="danger">Danger is unchanged</Tag>
  </>
)
