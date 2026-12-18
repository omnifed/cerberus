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
 * The last two depend on the Panda config that generates that
 * `styled-system` (`context.panda`), as this run leaves it: the factory is
 * renamed only when it will be `styled`, and a path only when Panda will
 * write `.js`. A config that keeps `outExtension: 'mjs'` keeps its paths; one
 * the codemod can't find or read is flagged. `export { cerberus } from`
 * becomes `export { styled as cerberus } from`, `jsx.cerberus` through a
 * namespace import becomes `jsx.styled`, and `export *` from
 * `styled-system/jsx` is flagged.
 *
 * In CSS/SCSS, the font variables and `[data-color-mode=X]` → `.X`. In HTML,
 * `data-color-mode` is flagged, not rewritten.
 *
 * Imports from `styled-system/specs/` are flagged (guide §2): Panda v2 writes
 * one `design-system.json` in another shape, so a person rewrites the reads.
 */
import path from 'node:path'
import type { ASTPath } from 'jscodeshift'
import { guide } from '../../guide'
import type { PandaConfig } from '../../panda-config'
import { TODO_TAG } from '../../todo'
import type { RuleId } from '../../rules'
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
const CODEGEN_URL = guide('regenerate-with---clean')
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
          'color-mode-selector',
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
        'color-mode-html',
        'data-color-mode is a class in v2: write class="light", "dark" or "system".',
        COLOR_MODE_URL,
      )
    }
  })
  return undefined
}

/** Why a config can't confirm a setting, for a flag; `null` when it can. */
function unconfirmed(
  config: PandaConfig | null,
  key: 'jsxFactory' | 'outExtension',
  source: string,
): string | null {
  if (!config) {
    return `the codemod found no panda.config that generates ${source}`
  }
  for (const setting of [key, 'outdir'] as const) {
    if (config[setting] === null) {
      return `${config.file} doesn't set ${setting} in a way the codemod can read`
    }
  }
  const outdir = (config.outdir as string).replace(/\/+$/, '')
  if (path.posix.basename(outdir) !== 'styled-system') {
    return `${config.file} writes to ${outdir}, not the styled-system folder of ${source}`
  }
  return null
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
          'color-mode-class-name',
          'data-color-mode is a class in v2. Add the mode (light, dark or system) to className.',
          COLOR_MODE_URL,
        )
      }
    })

    // cerberus from styled-system/jsx → styled, and the JSX types named
    // after the factory: HTMLCerberusProps → HTMLStyledProps. Only when the
    // Panda config that generates that styled-system is known to write
    // `styled` after this run: one that keeps jsxFactory: 'cerberus' (in
    // another package, or not rewritten by v2/config) still exports cerberus.
    const bindings = moduleBindings(j, root)
    /** The flag when `name` can't be renamed for `source`, else `null`. */
    const factoryBlocked = (
      source: string,
      name: string,
      next: string,
    ): { rule: RuleId; message: string } | null => {
      const config = context.panda(source)
      const reason = unconfirmed(config, 'jsxFactory', source)
      if (reason) {
        return {
          rule: 'factory-unconfirmed',
          message: `${name} from styled-system is ${next} in v2 once the Panda config sets jsxFactory: 'styled' (the default), but ${reason}. Check the config that generates ${source}: remove any jsxFactory: 'cerberus', then rename ${name} to ${next}.`,
        }
      }
      const factory = (config as PandaConfig).jsxFactory as string
      if (factory === 'styled') return null
      return {
        rule: 'factory-config-kept',
        message: `${(config as PandaConfig).file} sets jsxFactory: '${factory}', so ${source} keeps exporting ${factory}. v2 uses styled: remove jsxFactory from the config, then rename ${name} to ${next}.`,
      }
    }
    const isStyledSystem = (p: ASTPath<any>) =>
      typeof p.node.source?.value === 'string' &&
      STYLED_SYSTEM.test(p.node.source.value)

    root
      .find(j.ImportDeclaration)
      .filter(isStyledSystem)
      .forEach((p: ASTPath<any>) => {
        const source: string = p.node.source.value
        const specifiers: any[] = p.node.specifiers ?? []
        for (const specifier of [...specifiers]) {
          if (specifier.type === 'ImportNamespaceSpecifier') {
            // import * as jsx from 'styled-system/jsx': jsx.cerberus.div
            if (renameNamespaceMembers(specifier.local.name, source)) {
              changed = true
            }
            continue
          }
          if (specifier.type !== 'ImportSpecifier') continue
          const imported: string = specifier.imported.name
          const next = styledName(imported)
          if (!next) continue
          const line = lineOf(specifier)
          const blocked = factoryBlocked(source, imported, next)
          if (blocked) {
            context.flag(line, blocked.rule, blocked.message, FACTORY_URL)
            continue
          }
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
              'factory-clash',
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

    /** `jsx.cerberus` → `jsx.styled` through a namespace import. */
    function renameNamespaceMembers(local: string, source: string) {
      let renamed = false
      for (const ref of findReferences(j, root, local)) {
        const parent = ref.path.parent?.node
        const field = ref.path.name
        const property =
          (parent?.type === 'MemberExpression' &&
            field === 'object' &&
            !parent.computed &&
            parent.property) ||
          (parent?.type === 'JSXMemberExpression' &&
            field === 'object' &&
            parent.property) ||
          (parent?.type === 'TSQualifiedName' &&
            field === 'left' &&
            parent.right)
        const name: string | undefined = property?.name
        const next = name ? styledName(name) : undefined
        if (!next) continue
        const line = lineOf(parent)
        const blocked = factoryBlocked(
          source,
          `${local}.${name}`,
          `${local}.${next}`,
        )
        if (blocked) {
          context.flag(line, blocked.rule, blocked.message, FACTORY_URL)
          continue
        }
        property.name = next
        context.edit(line, `${local}.${name}`, `${local}.${next}`)
        renamed = true
      }
      return renamed
    }

    // Re-exports keep the name they export: export { cerberus } from
    // 'styled-system/jsx' → export { styled as cerberus } from …
    root
      .find(j.ExportNamedDeclaration)
      .filter(isStyledSystem)
      .forEach((p: ASTPath<any>) => {
        const source: string = p.node.source.value
        p.node.specifiers = (p.node.specifiers ?? []).map((specifier: any) => {
          const name: string | undefined =
            specifier.local?.name ?? specifier.local?.value
          const next = name ? styledName(name) : undefined
          if (!name || !next) return specifier
          const line = lineOf(specifier)
          const blocked = factoryBlocked(source, name, next)
          if (blocked) {
            context.flag(line, blocked.rule, blocked.message, FACTORY_URL)
            return specifier
          }
          const exported: string =
            specifier.exported?.name ?? specifier.exported?.value ?? name
          context.edit(line, name, next)
          changed = true
          const replacement: any = j.exportSpecifier.from({
            local: j.identifier(next),
            exported: j.identifier(exported),
          })
          replacement.exportKind = specifier.exportKind
          return replacement
        })
      })
    // export * from 'styled-system/jsx' passes the new names on: the files
    // that import cerberus from this one are out of reach
    root
      .find(j.ExportAllDeclaration)
      .filter(
        (p: ASTPath<any>) =>
          isStyledSystem(p) &&
          /(?:^|\/)styled-system\/jsx(?:\/[\w.-]+)?$/.test(p.node.source.value),
      )
      .forEach((p: ASTPath<any>) => {
        context.flag(
          lineOf(p.node),
          'factory-reexport',
          `This re-exports ${p.node.source.value}, whose factory is styled in v2: files that import cerberus or the HTMLCerberusProps types from this file need styled and HTMLStyledProps.`,
          FACTORY_URL,
        )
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
          'panda-spec-file',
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
            'color-mode-string',
            "This string names data-color-mode, which v2 doesn't set. Use the light, dark or system class.",
            COLOR_MODE_URL,
          )
        }
        let next = renameFonts(node.value, (_, from, to) =>
          context.edit(lineOf(node), from, to),
        )
        if (STYLED_SYSTEM_MJS.test(next)) {
          // Panda v2 writes .js unless the config keeps outExtension: 'mjs'
          const config = context.panda(next)
          const js = `${next.slice(0, -'.mjs'.length)}.js`
          const reason = unconfirmed(config, 'outExtension', next)
          const extension = config?.outExtension
          if (reason || (extension !== 'js' && extension !== 'mjs')) {
            context.flag(
              lineOf(node),
              reason ? 'mjs-path-unconfirmed' : 'mjs-path-extension',
              reason
                ? `Panda v2 writes styled-system files as .js unless its config sets outExtension: 'mjs', but ${reason}. Point this path at the extension that config writes (${js} by default), and run panda codegen --clean before you start the app.`
                : `${(config as PandaConfig).file} sets outExtension: '${extension}': point this path at the .${extension} file Panda v2 writes, and run panda codegen --clean before you start the app.`,
              CODEGEN_URL,
            )
          } else if (extension === 'js') {
            context.edit(lineOf(node), next, js)
            next = js
          }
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
    'regenerate-with---clean',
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
