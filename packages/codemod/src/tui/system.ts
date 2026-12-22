/**
 * The summary's copy and open keys: the platform's clipboard tool and file
 * opener. Injectable, so the keys can be tested without touching the
 * machine.
 */
import { spawn, spawnSync } from 'node:child_process'

export interface System {
  /** Put text on the clipboard. Returns whether a clipboard tool took it. */
  copy(text: string): boolean
  /** Open a file or URL with the default app. */
  open(target: string): void
  /** Start a program that has its own window: an editor. */
  launch(argv: string[]): void
}

type Command = [command: string, args: string[]]

/** Clipboard tools to try, in order. */
export function clipboardCommands(
  platform: string,
  env: Record<string, string | undefined>,
): Command[] {
  if (platform === 'darwin') return [['pbcopy', []]]
  if (platform === 'win32') return [['clip', []]]
  return [
    ...(env.WAYLAND_DISPLAY ? [['wl-copy', []] as Command] : []),
    ['xclip', ['-selection', 'clipboard']],
    ['xsel', ['--clipboard', '--input']],
  ]
}

/**
 * The command that opens a file or URL with the default app. None of them
 * goes through a shell: on Windows `explorer.exe` takes the target as is,
 * where `cmd /c start` would read `&` or `^` in a path as more commands.
 */
export function openCommand(platform: string, target: string): Command {
  if (platform === 'darwin') return ['open', [target]]
  if (platform === 'win32') return ['explorer.exe', [target]]
  return ['xdg-open', [target]]
}

export function createSystem(
  platform: string = process.platform,
  env: Record<string, string | undefined> = process.env,
  run: typeof spawnSync = spawnSync,
  launch: typeof spawn = spawn,
): System {
  const start = (command: string, args: string[]) => {
    const child = launch(command, args, { detached: true, stdio: 'ignore' })
    // A missing opener is not worth a crash
    child.on('error', () => {})
    child.unref()
  }
  return {
    copy(text) {
      return clipboardCommands(platform, env).some(([command, args]) => {
        const result = run(command, args, {
          input: text,
          stdio: ['pipe', 'ignore', 'ignore'],
        })
        return !result.error && result.status === 0
      })
    },
    open(target) {
      const [command, args] = openCommand(platform, target)
      start(command, args)
    },
    launch: ([command, ...args]) => start(command, args),
  }
}
