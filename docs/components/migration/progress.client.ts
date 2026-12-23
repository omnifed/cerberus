'use client'

import { MIGRATION_STEPS } from '@/data/migration/steps'
import { useSyncExternalStore } from 'react'

const KEY = 'cerberus-v2-migration'
const NONE: readonly number[] = []

let cached: { raw: string | null; steps: readonly number[] } = {
  raw: null,
  steps: NONE,
}
/** For a browser that blocks storage. */
let memory: string | null = null
const listeners = new Set<() => void>()

function read(): readonly number[] {
  let raw = memory
  try {
    raw = localStorage.getItem(KEY) ?? memory
  } catch {
    // Storage is blocked: keep it for this visit
  }
  if (raw === cached.raw) return cached.steps
  let steps: readonly number[] = NONE
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]')
    if (Array.isArray(parsed)) {
      steps = MIGRATION_STEPS.map((_, i) => i + 1).filter((n) =>
        parsed.includes(n),
      )
    }
  } catch {
    // Not ours, or cut short: start over
  }
  cached = { raw, steps }
  return steps
}

function write(steps: readonly number[]) {
  memory = JSON.stringify(steps)
  try {
    localStorage.setItem(KEY, memory)
  } catch {
    // Storage is blocked
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

/** The steps someone ticked, remembered by their browser. */
export function useMigrationProgress() {
  const done = useSyncExternalStore(subscribe, read, () => NONE)
  const total = MIGRATION_STEPS.length

  return {
    done,
    total,
    label:
      done.length === total
        ? `All ${total} steps are done`
        : done.length
          ? `${done.length} of ${total} done`
          : `${total} steps`,
    isDone: (step: number) => done.includes(step),
    setDone: (step: number, value: boolean) =>
      write(value ? [...read(), step] : read().filter((n) => n !== step)),
    clear: () => write(NONE),
  }
}
