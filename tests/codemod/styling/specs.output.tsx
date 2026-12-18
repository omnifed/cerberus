// TODO(cerberus-v2): Panda v2 doesn't write styled-system/specs/recipes.json: panda codegen --spec writes styled-system/specs/design-system.json, in another shape. Read what you need from there. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#panda-spec-files [panda-spec-file]
import recipesSpec from 'styled-system/specs/recipes.json'
// TODO(cerberus-v2): Panda v2 doesn't write styled-system/specs/patterns.json: panda codegen --spec writes styled-system/specs/design-system.json, in another shape. Read what you need from there. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#panda-spec-files [panda-spec-file]
import patterns from '@/styled-system/specs/patterns.json'
import data from 'styled-system/specs/design-system.json'
// TODO(cerberus-v2): Panda v2 doesn't write styled-system/specs/tokens.json: panda codegen --spec writes styled-system/specs/design-system.json, in another shape. Read what you need from there. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#panda-spec-files [panda-spec-file]
export { default as tokens } from '../styled-system/specs/tokens.json'

export const sizes = recipesSpec.data.find((r) => r.name === 'button')
export const all = [patterns, data]
