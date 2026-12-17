/**
 * `v2/styling`: theme and styling changes (guide §4).
 *
 * In JS/TS:
 * - condition keys: `_cerberusTheme` → `_themeCerberus` (and the Acheron,
 *   Elysium and Oceanus themes), `_lightMode`/`_darkMode`/`_systemMode` →
 *   `_light`/`_dark`/`_system`, as object keys and JSX style props
 * - `data-color-mode="dark"` → `className="dark"` on JSX elements
 * - `cerberus` from `styled-system/jsx` → `styled`, and the JSX types named
 *   after the factory (`HTMLCerberusProps` → `HTMLStyledProps`)
 * - `--font-poppins` → `--font-body`, `--font-recursive` → `--font-mono` in
 *   every string literal and template-literal chunk
 * - a path to a v1 `styled-system/**.mjs` file → `.js` (Panda v2 writes
 *   `.js`, and `codegen --clean` removes the `.mjs` files), in imports,
 *   exports, `require()` and any other string such as a bundler alias
 *
 * In CSS/SCSS, the font variables and `[data-color-mode=X]` → `.X`. In HTML,
 * `data-color-mode` is flagged, not rewritten.
 *
 * Imports from `styled-system/specs/` are flagged (guide §2): Panda v2 writes
 * one `design-system.json` in another shape, so a person rewrites the reads.
 */
import type { ASTPath } from 'jscodeshift'
import { guide } from '../../guide'
import { TODO_TAG } from '../../todo'
import type { Transform, TransformContext } from '../../types'
import {
  findReferences,
  jsTransform,
  lineOf,
  moduleBindings,
  quotedString,
} from '../js'

export const CONDITION_RENAMES: Record<string, string> = {
  _cerberusTheme: '_themeCerberus',
  _acheronTheme: '_themeAcheron',
  _elysiumTheme: '_themeElysium',
  _oceanusTheme: '_themeOceanus',
  _lightMode: '_light',
  _darkMode: '_dark',
  _systemMode: '_system',
}

export const FONT_VARIABLES: Record<string, string> = {
  '--font-poppins': '--font-body',
  '--font-recursive': '--font-mono',
}

const FONT_VARIABLE = /--font-(?:poppins|recursive)(?![\w-])/g
const COLOR_MODES = new Set(['light', 'dark', 'system'])
/** `styled-system/jsx`, `styled-system/types` and their files, from any folder. */
const STYLED_SYSTEM = /(?:^|\/)styled-system\/(?:jsx|types)(?:\/[\w.-]+)?$/
/** A whole string that is a path to a file in `styled-system/` ending in `.mjs`. */
const STYLED_SYSTEM_MJS =
  /(?:^|\/)styled-system\/(?:[^\s'"`]+\/)?[^\s/'"`]+\.mjs$/
/** A Panda v1 spec file in `styled-system/specs/` (v2 writes `design-system.json`). */
const SPEC_FILE = /(?:^|\/)styled-system\/specs\/(?!design-system\.json$)/

/**
 * The v2 name of a `styled-system` export named after the v1 factory:
 * `cerberus` → `styled`, `HTMLCerberusProps` → `HTMLStyledProps`.
 */
export function styledName(name: string): string | undefined {
  if (name === 'cerberus') return 'styled'
  const match = /^(HTML)?Cerberus(\w*)$/.exec(name)
  return match ? `${match[1] ?? ''}Styled${match[2]}` : undefined
}

const COLOR_MODE_URL = guide('color-modes-use-class-names')
const SPEC_URL = guide('panda-spec-files')
const FACTORY_URL = guide(
  'the-panda-factory-is-styled-cerberus-comes-from-react',
)

/** 1-based line of an offset in `text`. */
function lineAt(text: string, offset: number) {
  let line = 1
  for (let i = 0; i < offset; i++) if (text.charCodeAt(i) === 10) line++
  return line
}

/** Whether an offset sits on a line holding one of our TODO comments. */
function onTodoLine(text: string, offset: number) {
  const start = text.lastIndexOf('\n', offset - 1) + 1
  const end = text.indexOf('\n', offset)
  return text.slice(start, end === -1 ? undefined : end).includes(TODO_TAG)
}

function renameFonts(
  text: string,
  onRename: (offset: number, from: string, to: string) => void,
) {
  return text.replace(FONT_VARIABLE, (match, offset: number) => {
    if (onTodoLine(text, offset)) return match
    onRename(offset, match, FONT_VARIABLES[match])
    return FONT_VARIABLES[match]
  })
}

/** The CSS/SCSS text pass. */
function stylesheet(source: string, context: TransformContext) {
  let output = renameFonts(source, (offset, from, to) =>
    context.edit(lineAt(source, offset), from, to),
  )
  output = output.replace(
    /\[\s*data-color-mode\s*(?:=\s*(["']?)([\w-]+)\1\s*)?\]/g,
    (match, _quote, mode: string | undefined, offset: number) => {
      // Our own TODO comments quote the selector
      if (onTodoLine(output, offset)) return match
      const line = lineAt(output, offset)
      if (!mode || !COLOR_MODES.has(mode)) {
        context.flag(
          line,
          `${match} targets data-color-mode, which v2 doesn't set. Use the light, dark or system class.`,
          COLOR_MODE_URL,
        )
        return match
      }
      context.edit(line, match, `.${mode}`)
      return `.${mode}`
    },
  )
  return output === source ? undefined : output
}

/** HTML is flagged, not rewritten. */
function html(source: string, context: TransformContext) {
  source.split('\n').forEach((text, index) => {
    if (text.includes('data-color-mode') && !text.includes(TODO_TAG)) {
      context.flag(
        index + 1,
        'data-color-mode is a class in v2: write class="light", "dark" or "system".',
        COLOR_MODE_URL,
      )
    }
  })
  return undefined
}

const isString = (node: any) =>
  node?.type === 'StringLiteral' ||
  (node?.type === 'Literal' && typeof node.value === 'string')

const scripts = jsTransform(
  { name: 'v2/styling', title: 'Styling', description: '' },
  ({ j, root, context }) => {
    let changed = false

    // Condition keys: { _darkMode: … } and <Box _darkMode={…} />
    root.find(j.Node).forEach((path: ASTPath<any>) => {
      const node = path.node
      if (
        (node.type === 'ObjectProperty' || node.type === 'Property') &&
        !node.computed
      ) {
        const key = node.key
        const name =
          key.type === 'Identifier'
            ? key.name
            : isString(key)
              ? key.value
              : undefined
        const next =
          name && Object.hasOwn(CONDITION_RENAMES, name)
            ? CONDITION_RENAMES[name]
            : undefined
        if (!next) return
        if (node.shorthand) node.shorthand = false
        node.key =
          key.type === 'Identifier' ? j.identifier(next) : j.stringLiteral(next)
        context.edit(lineOf(node), name as string, next)
        changed = true
      } else if (
        node.type === 'JSXAttribute' &&
        node.name.type === 'JSXIdentifier'
      ) {
        const name: string = node.name.name
        if (!Object.hasOwn(CONDITION_RENAMES, name)) return
        node.name = j.jsxIdentifier(CONDITION_RENAMES[name])
        context.edit(lineOf(node), name, CONDITION_RENAMES[name])
        changed = true
      }
    })

    // data-color-mode="dark" → className="dark"
    root.find(j.JSXOpeningElement).forEach((path: ASTPath<any>) => {
      const attributes: any[] = path.node.attributes
      const mode = attributes.find(
        (a) => a.type === 'JSXAttribute' && a.name.name === 'data-color-mode',
      )
      if (!mode) return
      const line = lineOf(mode)
      const className = attributes.find(
        (a) =>
          a.type === 'JSXAttribute' &&
          (a.name.name === 'className' || a.name.name === 'class'),
      )
      const value =
        mode.value?.type === 'JSXExpressionContainer' &&
        isString(mode.value.expression)
          ? mode.value.expression
          : mode.value
      if (!className) {
        mode.name = j.jsxIdentifier('className')
        if (value && isString(value))
          mode.value = quotedString(j, value.value, '"')
        context.edit(line, 'data-color-mode', 'className')
        changed = true
      } else if (isString(className.value) && value && isString(value)) {
        className.value = quotedString(
          j,
          `${className.value.value} ${value.value}`.trim(),
          '"',
        )
        attributes.splice(attributes.indexOf(mode), 1)
        context.edit(line, 'data-color-mode', 'className')
        changed = true
      } else {
        context.flag(
          line,
          'data-color-mode is a class in v2. Add the mode (light, dark or system) to className.',
          COLOR_MODE_URL,
        )
      }
    })

    // cerberus from styled-system/jsx → styled, and the JSX types named
    // after the factory: HTMLCerberusProps → HTMLStyledProps
    const bindings = moduleBindings(j, root)
    root
      .find(j.ImportDeclaration)
      .filter((p: ASTPath<any>) => STYLED_SYSTEM.test(p.node.source.value))
      .forEach((p: ASTPath<any>) => {
        const specifiers: any[] = p.node.specifiers ?? []
        for (const specifier of [...specifiers]) {
          if (specifier.type !== 'ImportSpecifier') continue
          const imported: string = specifier.imported.name
          const next = styledName(imported)
          if (!next) continue
          const line = lineOf(specifier)
          const local: string = specifier.local.name
          const existing = specifiers.find(
            (s) => s.type === 'ImportSpecifier' && s.imported.name === next,
          )
          /** Point every reference at `name`; `export { X }` keeps its name. */
          const renameReferences = (name: string) => {
            for (const ref of findReferences(j, root, local)) {
              if (ref.context === 'export') {
                ref.path.parent.replace(
                  j.exportSpecifier.from({
                    local: j.identifier(name),
                    exported: j.identifier(local),
                  }),
                )
              } else {
                ref.path.node.name = name
              }
            }
          }
          if (local !== imported) {
            // Aliased: only the imported name changes
            specifier.imported = j.identifier(next)
          } else if (existing) {
            renameReferences(existing.local.name)
            specifiers.splice(specifiers.indexOf(specifier), 1)
          } else if (bindings.has(next)) {
            context.flag(
              line,
              `${imported} from styled-system is ${next} in v2, but ${next} is already a name in this file. Rename one and update the import.`,
              FACTORY_URL,
            )
            continue
          } else {
            renameReferences(next)
            specifier.imported = j.identifier(next)
            specifier.local = j.identifier(next)
            bindings.add(next)
          }
          context.edit(line, imported, next)
          changed = true
        }
      })

    // Panda v1 spec files: v2 writes one design-system.json, in another shape
    root
      .find(j.Node)
      .filter(
        (p: ASTPath<any>) =>
          (p.node.type === 'ImportDeclaration' ||
            p.node.type === 'ExportNamedDeclaration' ||
            p.node.type === 'ExportAllDeclaration') &&
          typeof p.node.source?.value === 'string' &&
          SPEC_FILE.test(p.node.source.value),
      )
      .forEach((p: ASTPath<any>) => {
        context.flag(
          lineOf(p.node),
          `Panda v2 doesn't write ${p.node.source.value.replace(/^.*?(styled-system\/)/, '$1')}: panda codegen --spec writes styled-system/specs/design-system.json, in another shape. Read what you need from there.`,
          SPEC_URL,
        )
      })

    // Font variables in strings and template chunks, and .mjs paths into
    // styled-system in strings
    root.find(j.Node).forEach((path: ASTPath<any>) => {
      const node = path.node
      if (isString(node)) {
        if (
          node.value.includes('data-color-mode') &&
          path.parent?.node.type !== 'JSXAttribute'
        ) {
          context.flag(
            lineOf(node),
            "This string names data-color-mode, which v2 doesn't set. Use the light, dark or system class.",
            COLOR_MODE_URL,
          )
        }
        let next = renameFonts(node.value, (_, from, to) =>
          context.edit(lineOf(node), from, to),
        )
        if (STYLED_SYSTEM_MJS.test(next)) {
          const js = `${next.slice(0, -'.mjs'.length)}.js`
          context.edit(lineOf(node), next, js)
          next = js
        }
        if (next !== node.value) {
          const raw: string = node.extra?.raw ?? node.raw ?? "'"
          path.replace(quotedString(j, next, raw[0]))
          changed = true
        }
      } else if (node.type === 'TemplateElement') {
        const raw = renameFonts(node.value.raw, (_, from, to) =>
          context.edit(lineOf(node), from, to),
        )
        if (raw !== node.value.raw) {
          node.value = {
            raw,
            cooked:
              node.value.cooked == null
                ? node.value.cooked
                : renameFonts(node.value.cooked, () => {}),
          }
          changed = true
        }
      }
    })

    return changed
  },
)

export const styling: Transform = {
  name: 'v2/styling',
  title: 'Styling',
  summary: 'Conditions, font variables, color modes, styled',
  sections: [
    'color-modes-use-class-names',
    'the-panda-factory-is-styled-cerberus-comes-from-react',
    'panda-spec-files',
  ],
  description:
    'Theme and color mode conditions, data-color-mode → className, cerberus → styled, font variables (JS, CSS, SCSS), styled-system .mjs paths → .js',
  accepts: (file) => scripts.accepts(file) || /\.(?:css|scss|html)$/.test(file),
  apply(source, context) {
    if (/\.(?:css|scss)$/.test(context.file)) return stylesheet(source, context)
    if (/\.html$/.test(context.file)) return html(source, context)
    return scripts.apply(source, context)
  },
}
