import {
  Accordion,
  AccordionItemGroup,
  CircularProgress,
  Tag,
} from '@cerberus-design/react'

export function Page(props: Record<string, string>) {
  return (
    <>
      <CircularProgress bgStyle="transparent" now={50} />
      <Accordion.ItemGroup heading="One" />
      <AccordionItemGroup heading="Two" />
      <Accordion.ItemGroup heading="Three" value="three" />
      <Accordion.ItemGroup heading="Four" {...props} />
      <Tag palette="secondaryAction">Filled</Tag>
      <Tag palette="secondaryAction" usage="outlined">Outlined</Tag>
      <Tag onClick={close} shape="square" palette="info">Closable</Tag>
      <Tag onClick={close} palette="danger">Closable ok</Tag>
      <Tag gradient="charon-light">Gradient, usage left out</Tag>
      <Tag gradient="charon-light" usage="outlined">Gradient ok</Tag>
      <Tag gradient="charon-light" usage="filled">Gradient filled</Tag>
      <Tag gradient="charon-light" {...props}>Gradient spread</Tag>
      <Tag palette="secondaryAction" {...props}>Unknown</Tag>
    </>
  )
}
