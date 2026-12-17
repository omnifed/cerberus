import {
  Accordion,
  AccordionItemGroup,
  CircularProgress,
  Table,
  Tag,
} from '@cerberus-design/react'

export function Page(props: Record<string, string>) {
  return (
    <>
      {/* TODO(cerberus-v2): Table.Root is only the wrapping div in v2: move caption and the table to <Table caption>. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#table */}
      <Table.Root caption="Users" sticky />
      <Table.Root />
      {/* TODO(cerberus-v2): bgStyle was removed from CircularProgress: use usage="filled" or usage="transparent". https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes */}
      <CircularProgress bgStyle="transparent" now={50} />
      {/* TODO(cerberus-v2): Accordion.ItemGroup requires a value in v2. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes */}
      <Accordion.ItemGroup heading="One" />
      {/* TODO(cerberus-v2): Accordion.ItemGroup requires a value in v2. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes */}
      <AccordionItemGroup heading="Two" />
      <Accordion.ItemGroup heading="Three" value="three" />
      <Accordion.ItemGroup heading="Four" {...props} />
      {/* TODO(cerberus-v2): Filled tags have no secondaryAction palette in v2: use another palette or usage="outlined". https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes */}
      <Tag palette="secondaryAction">Filled</Tag>
      <Tag palette="secondaryAction" usage="outlined">Outlined</Tag>
      {/* TODO(cerberus-v2): Closable tags (with onClick) have no shape in v2. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes */}
      {/* TODO(cerberus-v2): Closable tags take palette action, secondaryAction or danger in v2, not info. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes */}
      <Tag onClick={close} shape="square" palette="info">Closable</Tag>
      <Tag onClick={close} palette="danger">Closable ok</Tag>
      {/* TODO(cerberus-v2): Gradient tags take only usage="outlined" in v2. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes */}
      <Tag gradient="charon-light">Gradient</Tag>
      <Tag gradient="charon-light" usage="outlined">Gradient ok</Tag>
      <Tag palette="secondaryAction" {...props}>Unknown</Tag>
    </>
  )
}
