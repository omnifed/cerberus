/** Opens a file at a line in the person's own editor. */
import path from 'node:path'
import { onPath } from '../upgrade'

export interface EditorCommand {
  argv: string[]
  /** It draws in the terminal (Vim, nano): the codemod steps aside for it. */
  terminal: boolean
}

const TERMINAL = new Set([
  'vi',
  'vim',
  'nvim',
  'nano',
  'emacs',
  'hx',
  'helix',
  'micro',
  'kak',
])
const VSCODE = ['cursor', 'code', 'windsurf', 'codium', 'code-insiders']
const JETBRAINS = ['webstorm', 'idea', 'phpstorm', 'pycharm', 'fleet']

/** Splits `code --wait` and `"/Applications/My Editor/bin" -n`. */
const words = (command: string) =>
  [...command.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map(
    (match) => match[1] ?? match[2] ?? match[3],
  )

/**
 * `$VISUAL` or `$EDITOR`, then the editor whose terminal this is, then one
 * that's installed. Null: open the file with the system's default app.
 */
export function editorCommand(
  file: string,
  line: number,
  env: Record<string, string | undefined>,
  platform: string = process.platform,
): EditorCommand | null {
  const chosen = env.VISUAL || env.EDITOR
  const hosted =
    env.TERM_PROGRAM === 'vscode'
      ? VSCODE.find((name) => onPath(name, env, platform))
      : env.TERM_PROGRAM === 'zed' && onPath('zed', env, platform)
        ? 'zed'
        : undefined
  const command =
    chosen ||
    hosted ||
    [...VSCODE, 'zed', 'subl', ...JETBRAINS].find((name) =>
      onPath(name, env, platform),
    )
  if (!command) return null
  // `--wait` would hold the codemod until the file is closed
  const argv = words(command).filter((word) => !/^(?:-w|--wait)$/.test(word))
  const name = path.basename(argv[0]).replace(/\.(?:cmd|exe)$/, '')
  if (TERMINAL.has(name)) {
    const at =
      name === 'hx' || name === 'helix'
        ? [`${file}:${line}`]
        : [`+${line}`, file]
    return { argv: [...argv, ...at], terminal: true }
  }
  if (VSCODE.includes(name)) {
    return { argv: [...argv, '-g', `${file}:${line}`], terminal: false }
  }
  if (JETBRAINS.includes(name)) {
    return { argv: [...argv, '--line', String(line), file], terminal: false }
  }
  if (name === 'zed' || name === 'subl') {
    return { argv: [...argv, `${file}:${line}`], terminal: false }
  }
  return { argv: [...argv, file], terminal: false }
}
