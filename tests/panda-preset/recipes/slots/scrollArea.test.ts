import { describe, test, expect } from 'bun:test'
import { slotRecipes } from '@cerberus/panda-preset'

describe('scrollArea recipe', () => {
  const { scrollArea } = slotRecipes

  test('should be exported', () => {
    expect(scrollArea).toBeDefined()
  })
})

describe('scrollArea recipe styles', () => {
  const { scrollArea } = slotRecipes
  const base = scrollArea.base as Record<string, Record<string, any>>

  test('hides the native scrollbars in every engine', () => {
    expect(base.viewport.scrollbarWidth).toBe('none')
    expect(base.viewport['&::-webkit-scrollbar']).toEqual({ display: 'none' })
  })

  test('scrollbars are hidden until hover, scroll or drag', () => {
    expect(base.scrollbar.opacity).toBe('0')
    expect(base.scrollbar.pointerEvents).toBe('none')
    const shown =
      base.scrollbar['&:is([data-hover], [data-scrolling], [data-dragging])']
    expect(shown.opacity).toBe('1')
    expect(shown.pointerEvents).toBe('auto')
  })

  test('each bar only shows on the axis that overflows', () => {
    expect(base.scrollbar._horizontal['&:not([data-overflow-x])'].display).toBe(
      'none',
    )
    expect(base.scrollbar._vertical['&:not([data-overflow-y])'].display).toBe(
      'none',
    )
  })

  test('no fade with reduced motion', () => {
    expect(base.scrollbar._motionReduce).toEqual({ transition: 'none' })
    expect(base.thumb._motionReduce).toEqual({ transition: 'none' })
  })

  test('the thumb stays visible with forced colors', () => {
    expect(base.thumb['@media (forced-colors: active)']).toEqual({
      bgColor: 'CanvasText',
      forcedColorAdjust: 'none',
    })
  })
})

describe('scrollArea thumb placement', () => {
  const base = slotRecipes.scrollArea.base as Record<
    string,
    Record<string, any>
  >

  // Ark positions the thumb with a transform from the track's start, so the
  // thumb must sit at the start along the scroll axis on both orientations
  test('the thumb starts at the track start and hugs the outer edge', () => {
    expect(base.scrollbar.alignItems).toBe('flex-start')
    expect(base.scrollbar.justifyContent).toBe('flex-end')
    expect(base.scrollbar._horizontal.flexDirection).toBe('column')
    expect(base.scrollbar._vertical.flexDirection).toBe('row')
    expect(base.scrollbar._vertical.alignItems).toBeUndefined()
    expect(base.scrollbar._horizontal.justifyContent).toBeUndefined()
  })
})

describe('scrollArea stacking', () => {
  test('the root isolates the bars from page-level layers', () => {
    const base = slotRecipes.scrollArea.base as Record<
      string,
      Record<string, any>
    >
    expect(base.root.isolation).toBe('isolate')
  })
})
