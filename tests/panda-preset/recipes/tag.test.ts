import { recipes } from '@cerberus/panda-preset'
import { describe, expect, test } from 'bun:test'

describe('tag recipe', () => {
  const { tag } = recipes
  const PAGE_TEXT_INITIAL = 'page.text.initial'

  test('should be exported', () => {
    expect(tag).toBeDefined()
  })

  test('should have a base style', () => {
    expect(tag.base).toMatchObject({
      alignItems: 'center',
      display: 'inline-flex',
      gap: 'xs',
      justifyContent: 'center',
      lineHeight: '0',
      textTransform: 'capitalize',
      userSelect: 'none',
      whiteSpace: 'nowrap',
    })
  })

  test('should have an page palette variant', () => {
    expect(tag.variants?.palette.page).toMatchObject({
      colorPalette: 'page',
    })
  })

  test('should have an info palette variant', () => {
    expect(tag.variants?.palette.info).toMatchObject({
      colorPalette: 'info',
    })
  })

  test('should have an success palette variant', () => {
    expect(tag.variants?.palette.success).toMatchObject({
      colorPalette: 'success',
    })
  })

  test('should have an warning palette variant', () => {
    expect(tag.variants?.palette.warning).toMatchObject({
      colorPalette: 'warning',
    })
  })

  test('should have an danger palette variant', () => {
    expect(tag.variants?.palette.danger).toMatchObject({
      colorPalette: 'danger',
    })
  })

  test('should have a secondaryAction palette variant', () => {
    expect(tag.variants?.palette.secondaryAction).toMatchObject({
      colorPalette: 'secondaryAction',
    })
  })

  test('should have an outlined usage variant', () => {
    expect(tag.variants?.usage.outlined).toMatchObject({
      bgColor: 'inherit',
      border: '1.5px solid',
      borderColor: 'colorPalette.border.initial',
      color: 'colorPalette.text.100',
      _pagePalette: {
        color: PAGE_TEXT_INITIAL,
      },
      _warningPalette: {
        color: 'colorPalette.text.initial',
      },
    })
  })

  test('should have a filled usage variant', () => {
    expect(tag.variants?.usage.filled).toMatchObject({
      bgColor: 'colorPalette.surface.200',
      color: 'colorPalette.text.200',
      _secondaryActionPalette: {
        bgColor: 'secondaryAction.bg.initial',
        color: 'secondaryAction.text.100',
      },
    })
  })

  test('should have a pill shape variant', () => {
    expect(tag.variants?.shape.pill).toMatchObject({
      fontWeight: 400,
      h: '1.5rem',
      px: '2',
      rounded: 'full',
      textStyle: 'label-sm',
    })
  })

  test('should have a square shape variant', () => {
    expect(tag.variants?.shape.square).toMatchObject({
      fontWeight: 600,
      h: '1.625rem',
      px: '3',
      rounded: 'md',
      textStyle: 'label-md',
    })
  })

  test('should have default variants', () => {
    expect(tag.defaultVariants).toMatchObject({
      palette: 'page',
      usage: 'filled',
      shape: 'pill',
    })
  })
})
