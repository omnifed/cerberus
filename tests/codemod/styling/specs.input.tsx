import recipesSpec from 'styled-system/specs/recipes.json'
import patterns from '@/styled-system/specs/patterns.json'
import data from 'styled-system/specs/design-system.json'
export { default as tokens } from '../styled-system/specs/tokens.json'

export const sizes = recipesSpec.data.find((r) => r.name === 'button')
export const all = [patterns, data]
