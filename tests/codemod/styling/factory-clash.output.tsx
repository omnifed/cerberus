// TODO(cerberus-v2): cerberus from styled-system is styled in v2, but styled is already a name in this file. Rename one and update the import. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#the-panda-factory-is-styled-cerberus-comes-from-react [factory-clash]
import { cerberus } from 'styled-system/jsx'
import styled from 'styled-components'

export const A = () => <cerberus.div />
export const B = styled.div``
