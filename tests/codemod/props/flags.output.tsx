import {
  Accordion,
  AccordionItemGroup,
  CircularProgress,
  Tag,
} from '@cerberus-design/react'

export function Page(props: Record<string, string>) {
  return (
    <>
      {/* TODO(cerberus-v2): bgStyle was removed from CircularProgress: use usage="filled" or usage="transparent". https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [circular-progress-bg-style] */}
      <CircularProgress bgStyle="transparent" now={50} />
      {/* TODO(cerberus-v2): Accordion.ItemGroup requires a value in v2. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [accordion-item-group-value] */}
      <Accordion.ItemGroup heading="One" />
      {/* TODO(cerberus-v2): Accordion.ItemGroup requires a value in v2. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [accordion-item-group-value] */}
      <AccordionItemGroup heading="Two" />
      <Accordion.ItemGroup heading="Three" value="three" />
      <Accordion.ItemGroup heading="Four" {...props} />
      {/* TODO(cerberus-v2): Filled tags have no secondaryAction palette in v2: use another palette or usage="outlined". https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [tag-filled-secondary-action] */}
      <Tag palette="secondaryAction">Filled</Tag>
      <Tag palette="secondaryAction" usage="outlined">Outlined</Tag>
      {/* TODO(cerberus-v2): Closable tags (with onClick) have no shape in v2. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [tag-closable-shape] */}
      {/* TODO(cerberus-v2): Closable tags take palette action, secondaryAction or danger in v2, not info. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [tag-closable-palette] */}
      <Tag onClick={close} shape="square" palette="info">Closable</Tag>
      <Tag onClick={close} palette="danger">Closable ok</Tag>
      <Tag gradient="charon-light">Gradient, usage left out</Tag>
      <Tag gradient="charon-light" usage="outlined">Gradient ok</Tag>
      {/* TODO(cerberus-v2): Gradient tags take only usage="outlined" in v2. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [tag-gradient-usage] */}
      <Tag gradient="charon-light" usage="filled">Gradient filled</Tag>
      {/* TODO(cerberus-v2): Gradient tags take only usage="outlined" in v2, and the spread here can set usage: check it. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [tag-gradient-usage] */}
      <Tag gradient="charon-light" {...props}>Gradient spread</Tag>
      <Tag palette="secondaryAction" {...props}>Unknown</Tag>
    </>
  )
}
