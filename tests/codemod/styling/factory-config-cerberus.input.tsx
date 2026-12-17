// The config still sets jsxFactory: 'cerberus': styled-system/jsx keeps
// exporting cerberus, so the import stays
import { cerberus } from 'styled-system/jsx'
import type { HTMLCerberusProps } from 'styled-system/jsx'

export const Link = (props: HTMLCerberusProps<'a'>) => <cerberus.a {...props} />
