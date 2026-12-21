import { Accordion, Admonition, Tag, type TagProps } from '@cerberus-design/react'
import { fileStatus as status } from 'styled-system/recipes'
import { Warning } from '@carbon/icons-react'

// size moves from each group to the Accordion; a second group with the
// same size just drops it
export const Groups = () => (
  <Accordion size="sm">
    <Accordion.ItemGroup heading="One" value="one">
      One
    </Accordion.ItemGroup>
    <Accordion.ItemGroup heading="Two" value="two">
      Two
    </Accordion.ItemGroup>
  </Accordion>
)

// Groups that disagree: the second one is flagged
export const Mixed = () => (
  <Accordion.Root size="sm">
    <Accordion.ItemGroup heading="One" value="one" />
    {/* TODO(cerberus-v2): size moved from <Accordion.ItemGroup> to <Accordion> in v2, and the Accordion already sets it: keep one. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [variant-root-conflict] */}
    <Accordion.ItemGroup heading="Two" value="two" size="lg" />
  </Accordion.Root>
)

// No Accordion in this JSX: flagged
export const Lone = () => (
  // TODO(cerberus-v2): size moved from <Accordion.ItemGroup> to <Accordion> in v2: move it to the Accordion around this Accordion.ItemGroup. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [variant-root-missing]
  <Accordion.ItemGroup heading="Alone" value="alone" size="sm" />
)

export const Note = () => (
  <Admonition heading="Careful">
    <Admonition.Indicator><Warning /></Admonition.Indicator>
    Content body
  </Admonition>
)

// TODO(cerberus-v2): The fileStatus recipe has no status variant in v2: the root sets data-status. Remove status and style [data-status=…] instead. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [file-status-variant]
export const styles = status({ status: 'done' })
// TODO(cerberus-v2): The fileStatus recipe has no status variant in v2: the root sets data-status. Remove status and style [data-status=…] instead. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [file-status-variant]
export const raw = status.raw({ palette: 'danger', status: 'todo' })
export const fine = status({ palette: 'danger' })

// Filled and outlined tags take every v1 palette, secondaryAction included
// (#2921): only a closable palette that isn't a literal is flagged
export const Tags = ({ palette }: { palette: TagProps['palette'] }) => (
  <>
    <Tag palette="secondaryAction">Filled</Tag>
    <Tag palette="secondaryAction" usage="outlined">Outlined</Tag>
    <Tag palette={palette}>Filled variable</Tag>
    <Tag palette={palette} usage="outlined">Outlined variable</Tag>
    {/* TODO(cerberus-v2): Tag palette isn't a literal: closable tags (with onClick) take only secondaryAction, page or danger in v2, and v1 rendered page as secondaryAction. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [tag-palette-dynamic] */}
    <Tag palette={palette} onClick={() => {}}>Closable variable</Tag>
  </>
)
