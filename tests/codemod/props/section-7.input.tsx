import { Accordion, Admonition, Tag, type TagProps } from '@cerberus-design/react'
import { fileStatus as status } from 'styled-system/recipes'
import { Warning } from '@carbon/icons-react'

// size moves from each group to the Accordion; a second group with the
// same size just drops it
export const Groups = () => (
  <Accordion>
    <Accordion.ItemGroup heading="One" value="one" size="sm">
      One
    </Accordion.ItemGroup>
    <Accordion.ItemGroup heading="Two" value="two" size="sm">
      Two
    </Accordion.ItemGroup>
  </Accordion>
)

// Groups that disagree: the second one is flagged
export const Mixed = () => (
  <Accordion.Root>
    <Accordion.ItemGroup heading="One" value="one" size="sm" />
    <Accordion.ItemGroup heading="Two" value="two" size="lg" />
  </Accordion.Root>
)

// No Accordion in this JSX: flagged
export const Lone = () => (
  <Accordion.ItemGroup heading="Alone" value="alone" size="sm" />
)

export const Note = () => (
  <Admonition heading="Careful" icon={<Warning />}>
    Content body
  </Admonition>
)

export const styles = status({ status: 'done' })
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
    <Tag palette={palette} onClick={() => {}}>Closable variable</Tag>
  </>
)
