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
      <Table.Root caption="Users" sticky />
      <Table.Root />
      <CircularProgress bgStyle="transparent" now={50} />
      <Accordion.ItemGroup heading="One" />
      <AccordionItemGroup heading="Two" />
      <Accordion.ItemGroup heading="Three" value="three" />
      <Accordion.ItemGroup heading="Four" {...props} />
      <Tag palette="secondaryAction">Filled</Tag>
      <Tag palette="secondaryAction" usage="outlined">Outlined</Tag>
      <Tag onClick={close} shape="square" palette="info">Closable</Tag>
      <Tag onClick={close} palette="danger">Closable ok</Tag>
      <Tag gradient="charon-light">Gradient</Tag>
      <Tag gradient="charon-light" usage="outlined">Gradient ok</Tag>
      <Tag palette="secondaryAction" {...props}>Unknown</Tag>
    </>
  )
}
