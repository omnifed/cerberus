import { Button, Text, cerberus } from '@cerberus-design/react'

export function Hero({ level }: { level: 'h1' | 'h2' }) {
  return (
    <>
      <cerberus.h1 textStyle="display-lg">
        Welcome
      </cerberus.h1>
      <cerberus.p color="page.text.100" />
      <cerberus.h2>Template</cerberus.h2>
      {/* TODO(cerberus-v2): Text is deprecated and its as prop isn't a string literal: use cerberus.<element> (cerberus.h1, cerberus.p…). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#text-is-deprecated [text-as-dynamic] */}
      <Text as={level}>Dynamic</Text>
      <Text>Plain</Text>
      <Button>Go</Button>
    </>
  )
}
