/** A migrated v1 app in a temp folder, for the guided tests. */
import { main } from '@cerberus-design/codemod'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

export interface App {
  dir: string
  write: (file: string, content: string) => void
  read: (file: string) => string
  remove: () => void
}

export function tempApp(): App {
  const dir = mkdtempSync(path.join(tmpdir(), 'codemod-guided-'))
  return {
    dir,
    write(file, content) {
      const full = path.join(dir, file)
      mkdirSync(path.dirname(full), { recursive: true })
      writeFileSync(full, content)
    },
    read: (file) => readFileSync(path.join(dir, file), 'utf8'),
    remove: () => rmSync(dir, { recursive: true, force: true }),
  }
}

/**
 * v1 code with one spot of each kind: a choice (the filled gradient tag), a
 * fix with one right answer (a closable tag's shape) and one for a
 * person (the removed component).
 */
export const V1_FILES = {
  'src/tags.tsx': `import { Tag } from '@cerberus-design/react'

export const New = () => (
  <Tag gradient="charon-light" usage="filled">
    New
  </Tag>
)
`,
  'src/closable.tsx': `import { Tag } from '@cerberus-design/react'

export const Close = () => (
  <Tag onClick={() => {}} shape="square">
    Close me
  </Tag>
)
`,
  'src/upload.tsx': `import { FileUploadContent } from '@cerberus-design/react'

export const Upload = () => <FileUploadContent>Drop files</FileUploadContent>
`,
}

/** Writes the v1 files and runs the codemod on them. */
export async function migrated(): Promise<App> {
  const app = tempApp()
  app.write(
    'package.json',
    JSON.stringify({ dependencies: { '@cerberus-design/react': '^1.9.0' } }),
  )
  for (const [file, content] of Object.entries(V1_FILES)) {
    app.write(file, content)
  }
  const code = await main(
    ['v2', '--force', '--report', 'cerberus-v2-report.json'],
    {
      cwd: app.dir,
      env: {},
      isTTY: false,
      stdout: () => {},
      stderr: () => {},
    },
  )
  if (code !== 0) throw new Error(`the codemod exited ${code}`)
  return app
}
