import { danger, page, recipes, secondaryAction } from '@cerberus/panda-preset'
import { describe, expect, test } from 'bun:test'

describe('closableTag recipe', () => {
  const { closableTag } = recipes

  test('should be exported', () => {
    expect(closableTag).toBeDefined()
  })

  test('should have a base style', () => {
    expect(closableTag.base).toMatchObject({
      alignItems: 'center',
      display: 'inline-flex',
      gap: 'xs',
      justifyContent: 'center',
      lineHeight: '0',
      textTransform: 'capitalize',
      userSelect: 'none',
      whiteSpace: 'nowrap',
      border: '1px solid',
      fontWeight: 400,
      h: '2rem',
      ps: 'md',
      pe: 0,
      rounded: 'full',
      textStyle: 'label-sm',
    })
  })

  // #2929: no action palette, as in v1; page is the Figma's neutral tag
  test('should have palette variants', () => {
    expect(closableTag.variants?.palette).toEqual({
      secondaryAction,
      page,
      danger,
    })
  })

  test('should have filled and outlined usages', () => {
    expect(Object.keys(closableTag.variants?.usage ?? {})).toEqual([
      'filled',
      'outlined',
    ])
    expect(closableTag.variants?.usage.outlined).toMatchObject({
      bgColor: 'transparent',
    })
  })

  // The token pairings, contrast-checked in every theme, light and dark
  test.each([
    [
      'secondaryAction',
      'filled',
      {
        bgColor: 'secondaryAction.bg.initial',
        borderColor: 'secondaryAction.border.initial',
        color: 'action.text.inverse',
      },
    ],
    [
      'secondaryAction',
      'outlined',
      { borderColor: 'action.border.initial', color: 'action.text.inverse' },
    ],
    [
      'page',
      'filled',
      {
        bgColor: 'page.bg.100',
        borderColor: 'page.border.200',
        color: 'action.text.inverse',
      },
    ],
    [
      'page',
      'outlined',
      { borderColor: 'page.border.200', color: 'action.text.inverse' },
    ],
    [
      'danger',
      'filled',
      {
        bgColor: 'danger.surface.100',
        borderColor: 'danger.border.initial',
        color: 'danger.text.100',
      },
    ],
    [
      'danger',
      'outlined',
      { borderColor: 'danger.border.initial', color: 'danger.text.100' },
    ],
  ])('styles %s %s', (palette, usage, css) => {
    const found = closableTag.compoundVariants?.find(
      (variant: any) => variant.palette === palette && variant.usage === usage,
    )
    expect(found?.css).toMatchObject(css)
  })

  // The Figma skeleton, shown while `pending` (`data-pending`): in every
  // palette's compound variant, since Panda emits no CSS for a usage-only one
  test.each(
    ['secondaryAction', 'page', 'danger'].flatMap((palette) => [
      [
        palette,
        'filled',
        { bgColor: 'page.bg.100', borderColor: 'transparent', pe: 'md' },
      ],
      [palette, 'outlined', { borderColor: 'page.border.initial', pe: 'md' }],
    ]),
  )('a pending %s %s tag is a skeleton', (palette, usage, styles) => {
    const found = closableTag.compoundVariants?.find(
      (variant: any) => variant.palette === palette && variant.usage === usage,
    )
    expect(found?.css).toMatchObject({ '&[data-pending]': styles })
  })

  test('should have default variants', () => {
    expect(closableTag.defaultVariants).toMatchObject({
      palette: 'secondaryAction',
      usage: 'filled',
    })
  })
})
