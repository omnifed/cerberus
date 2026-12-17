import {
  clipboardCommands,
  createSystem,
  openCommand,
} from '@cerberus-design/codemod/tui'
import { describe, expect, test } from 'bun:test'
import { EventEmitter } from 'node:events'

describe('clipboardCommands', () => {
  test('one tool on macOS and Windows', () => {
    expect(clipboardCommands('darwin', {})).toEqual([['pbcopy', []]])
    expect(clipboardCommands('win32', {})).toEqual([['clip', []]])
  })

  test('Linux tries Wayland first when it runs', () => {
    expect(clipboardCommands('linux', {}).map(([c]) => c)).toEqual([
      'xclip',
      'xsel',
    ])
    expect(
      clipboardCommands('linux', { WAYLAND_DISPLAY: 'wayland-0' }).map(
        ([c]) => c,
      ),
    ).toEqual(['wl-copy', 'xclip', 'xsel'])
  })
})

describe('openCommand', () => {
  test('per platform', () => {
    expect(openCommand('darwin', 'a.json')).toEqual(['open', ['a.json']])
    // No shell on Windows: a path with & or ^ stays one argument
    expect(openCommand('win32', 'C:\\a&calc\\a.json')).toEqual([
      'explorer.exe',
      ['C:\\a&calc\\a.json'],
    ])
    expect(openCommand('linux', 'a.json')).toEqual(['xdg-open', ['a.json']])
  })
})

describe('createSystem', () => {
  test('copy pipes the text to the first tool that works', () => {
    const calls: Array<[string, string]> = []
    const run = ((
      command: string,
      _args: string[],
      options: { input: string },
    ) => {
      calls.push([command, options.input])
      if (command === 'wl-copy')
        return { error: new Error('ENOENT'), status: null }
      if (command === 'xclip') return { error: undefined, status: 1 }
      return { error: undefined, status: 0 }
    }) as never
    const system = createSystem('linux', { WAYLAND_DISPLAY: 'w' }, run)
    expect(system.copy('npx tsc')).toBe(true)
    expect(calls).toEqual([
      ['wl-copy', 'npx tsc'],
      ['xclip', 'npx tsc'],
      ['xsel', 'npx tsc'],
    ])
  })

  test('copy says when no tool took it', () => {
    const run = (() => ({ error: new Error('ENOENT'), status: null })) as never
    expect(createSystem('darwin', {}, run).copy('x')).toBe(false)
  })

  test('open starts the opener detached and survives a missing one', () => {
    const launched: Array<[string, string[], object]> = []
    let unref = false
    const child = Object.assign(new EventEmitter(), {
      unref: () => {
        unref = true
      },
    })
    const launch = ((command: string, args: string[], options: object) => {
      launched.push([command, args, options])
      return child
    }) as never
    createSystem('darwin', {}, undefined, launch).open('/tmp/report.json')
    expect(launched).toEqual([
      ['open', ['/tmp/report.json'], { detached: true, stdio: 'ignore' }],
    ])
    expect(unref).toBe(true)
    expect(() => child.emit('error', new Error('ENOENT'))).not.toThrow()
  })

  test('defaults to this machine', () => {
    const system = createSystem()
    expect(typeof system.copy).toBe('function')
    expect(typeof system.open).toBe('function')
  })
})
