// jsxFactory isn't a literal: the codemod can't tell what jsx exports
import { cerberus } from 'styled-system/jsx'

export const Link = () => <cerberus.a href="/" />
