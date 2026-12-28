import { DIAGRAMS } from '@/data/migration/parts'
import { css } from '@/styled-system/css'
import { Grid } from '@/styled-system/jsx'
import { Theme, type ColorModes } from '@cerberus-design/react'
import { Fragment, type ReactNode } from 'react'

const side = css({
  borderColor: 'page.border.initial',
  display: 'grid',
  gap: 'sm',
  gridTemplateRows: 'auto 1fr auto',
  px: 'lg',
  py: '0.875rem',
  '& + &': {
    borderTopStyle: 'solid',
    borderTopWidth: { base: '1px', md: '0' },
    borderInlineStartStyle: 'solid',
    borderInlineStartWidth: { base: '0', md: '1px' },
    borderColor: 'page.border.initial',
  },
})
const label = css({
  color: 'page.text.initial',
  fontSize: '0.8125rem',
  fontWeight: '600',
})
const caption = css({
  color: 'page.text.200',
  fontSize: '0.8125rem',
  lineHeight: '1.5',
})
const stage = css({
  alignContent: 'center',
  display: 'grid',
  gap: 'sm',
  justifyItems: 'center',
  minH: '8rem',
})

const box = css({
  border: '1.5px solid',
  borderColor: 'success.text.100',
  display: 'grid',
  fontFamily: 'mono',
  fontSize: '0.8125rem',
  gap: 'sm',
  minW: '11rem',
  px: '0.875rem',
  py: 'sm',
  rounded: 'xl',
  '&[data-inner]': { bgColor: 'success.text.100/12', minW: '0' },
  '&[data-broken]': {
    bgColor: 'danger.text.100/12',
    border: '1.5px dashed',
    borderColor: 'danger.text.100',
  },
})
const button = css({
  bgColor: 'action.bg.initial',
  color: 'action.text.initial',
  fontSize: '0.8125rem',
  fontWeight: '600',
  px: 'md',
  py: '0.4375rem',
  rounded: 'md',
})
const popover = css({
  bgColor: 'page.surface.initial',
  border: '1.5px solid',
  borderColor: 'page.border.200',
  display: 'grid',
  gap: 'sm',
  justifyItems: 'center',
  minW: '10.5rem',
  p: '1.125rem',
  rounded: 'xl',
})
const line = css({
  bgColor: 'page.border.initial',
  h: '2',
  rounded: 'full',
  w: '7rem',
  '&[data-short]': { w: '4.75rem' },
})
const checkbox = css({
  alignItems: 'center',
  display: 'flex',
  gap: 'sm',
  '& > :first-child': {
    bgColor: 'action.bg.initial',
    color: 'action.text.initial',
    display: 'grid',
    fontSize: 'xs',
    h: '5',
    placeItems: 'center',
    rounded: 'sm',
    w: '5',
  },
  '&[data-broken] > :first-child': {
    h: '2',
    outline: '1.5px dashed',
    outlineColor: 'danger.text.100',
    outlineOffset: '3px',
    rounded: '2px',
    w: '2',
  },
})

const themed = css({
  bgColor: 'page.surface.initial',
  border: '1.5px solid',
  borderColor: 'page.border.200',
  color: 'page.text.initial',
  display: 'grid',
  fontFamily: 'mono',
  fontSize: '0.8125rem',
  gap: 'sm',
  minW: '13rem',
  p: '0.875rem',
  rounded: 'xl',
  '&[data-broken]': {
    border: '1.5px dashed',
    borderColor: 'danger.text.100',
  },
})

/** A light page with a `mode="dark"` section, which renders as `section`. */
const nestedThemes = (section: ColorModes, broken: boolean) => (
  <Theme className={themed} key={section} mode="light" theme="acheron">
    mode="light"
    <Theme
      className={themed}
      data-broken={broken || undefined}
      mode={section}
      theme="acheron"
    >
      mode="dark"
      <span className={line} />
    </Theme>
  </Theme>
)

const DRAWINGS: Record<keyof typeof DIAGRAMS, [ReactNode, ReactNode]> = {
  root: [
    <div className={box} key="before">
      Field
      <div className={box} data-inner>
        Field.HelperText
      </div>
    </div>,
    <Fragment key="after">
      <div className={box}>Field</div>
      <div className={box} data-broken>
        Field.HelperText
      </div>
    </Fragment>,
  ],
  override: [
    <div className={popover} key="before">
      <span className={button}>Open</span>
    </div>,
    <Fragment key="after">
      <span className={button}>Open</span>
      <div className={popover}>
        <span className={line} />
        <span className={line} data-short />
      </div>
    </Fragment>,
  ],
  size: [
    <div className={checkbox} key="before">
      <span>✓</span>
      <span className={line} />
    </div>,
    <div className={checkbox} data-broken key="after">
      <span />
      <span className={line} />
    </div>,
  ],
  server: [
    <div className={box} key="before">
      page.tsx
      <div className={box} data-broken>
        'use client' wrapper
        <span className={button}>Invite</span>
      </div>
    </div>,
    <div className={box} key="after">
      page.tsx
      <span className={button}>Invite</span>
    </div>,
  ],
  nested: [nestedThemes('light', true), nestedThemes('dark', false)],
}

/** A small before and after. The captions say what the drawings show. */
export function BehaviorDiagram(props: { show: keyof typeof DIAGRAMS }) {
  const { before, after } = DIAGRAMS[props.show]
  const drawings = DRAWINGS[props.show]
  return (
    <Grid
      bgColor="page.surface.initial/80"
      border="1px solid"
      borderColor="page.border.100"
      gap="0"
      gridTemplateColumns={{ base: '1fr', md: '1fr 1fr' }}
      mb="lg"
      overflow="hidden"
      rounded="2xl"
    >
      {[before, after].map((view, i) => (
        <div className={side} key={view.label}>
          <p className={label}>{view.label}</p>
          <div aria-hidden className={stage}>
            {drawings[i]}
          </div>
          <p className={caption}>{view.caption}</p>
        </div>
      ))}
    </Grid>
  )
}
