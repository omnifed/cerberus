import { describe, test, expect } from 'bun:test'
import { slotRecipes } from '@cerberus/panda-preset'

describe('steps recipe', () => {
  const { steps } = slotRecipes

  test('should be exported', () => {
    expect(steps).toBeDefined()
  })

  test('should have a slot for every part', () => {
    expect(steps.slots).toEqual(
      expect.arrayContaining(['root', 'indicator', 'title', 'description']),
    )
  })

  test('should offer the action palettes', () => {
    expect(steps.variants).toMatchObject({
      palette: {
        action: { root: { colorPalette: 'action' } },
        secondaryAction: { root: { colorPalette: 'secondaryAction' } },
      },
    })
    expect(steps.defaultVariants).toMatchObject({ palette: 'action' })
  })
})
