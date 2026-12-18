import { Text } from '@cerberus-design/react'
import { cerberus } from 'styled-system/jsx'

// TODO(cerberus-v2): Text is deprecated: use cerberus.<element>, but cerberus is already a name in this file. Rename one and import cerberus from @cerberus-design/react. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#text-is-deprecated [text-cerberus-clash]
export const Title = () => <Text as="h2">Title</Text>
export const Box = cerberus.div
