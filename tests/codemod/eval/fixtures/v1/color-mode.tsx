'use client'

import { Button } from '@cerberus-design/react'
import type { HTMLAttributes } from 'react'

export function setMode(mode: 'light' | 'dark') {
  document.documentElement.dataset.colorMode = mode
}

export function isDark() {
  return document.documentElement.dataset.colorMode === 'dark'
}

export const DARK_SELECTOR = '[data-color-mode="dark"]'

export function findDarkRegions() {
  return document.querySelectorAll(DARK_SELECTOR)
}

export function ModePanel(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <div data-color-mode="dark" {...props}>
      <Button onClick={() => setMode('light')}>Light</Button>
    </div>
  )
}
