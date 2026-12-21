/**
 * `v2/styling`: theme and styling changes (guide §4).
 *
 * In JS/TS:
 * - condition keys: `_cerberusTheme` → `_themeCerberus` (and the Acheron,
 *   Elysium and Oceanus themes), `_lightMode`/`_darkMode`/`_systemMode` →
 *   `_light`/`_dark`/`_system`, as object keys and JSX style props
 * - `data-color-mode="dark"` → `className="dark"` on JSX elements, or into
 *   the className next to it: `className={cx('dark', css(…))}`, with `cx`
 *   imported from the app's `styled-system/css` when the file lacks it. A
 *   spread that can set className too is flagged
 * - `el.dataset.colorMode` (set, read or deleted) is flagged: it's the
 *   `data-color-mode` attribute, which v2 doesn't read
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
 *
 * Panda v2's generated types (guide §2): the token types move from
 * `styled-system/tokens` to `styled-system/types`, where v2 exports them
 * under the same names, and `TagVariant['gradient']` from
 * `styled-system/recipes` becomes `GradientTagVariant['gradient']`. The
 * types v2 removed (`CssProperties`, `TokenCategory`, the `types/csstype`
 * and `types/prop-type` files…) are flagged with the closest v2 type.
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
  inClosingTag,
  jsTransform,
  lineOf,
  moduleBindings,
  quotedString,
  removeStatement,
  resolvesToModule,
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
/** An import of `styled-system/css`: the folder or its index file. */
const STYLED_CSS = /(?:^|\/)styled-system\/css(?:\/index\.[cm]?[jt]s)?$/
/** What comes before `styled-system/` in an import from it. */
const STYLED_SYSTEM_PREFIX = /^((?:.*\/)?)styled-system\//
/** A Panda v1 spec file in `styled-system/specs/` (v2 writes `design-system.json`). */
const SPEC_FILE = /(?:^|\/)styled-system\/specs\/(?!design-system\.json$)/
/** `styled-system/tokens`: the folder or its files. Group 1 is the prefix. */
const STYLED_TOKENS =
  /^((?:.*\/)?)styled-system\/tokens(?:\/(?:index|tokens)(?:\.d)?(?:\.[cm]?[jt]s)?)?$/
/** `styled-system/types` or a file in it (group 2, no extension). */
const STYLED_TYPES =
  /^((?:.*\/)?)styled-system\/types(?:\/([\w-]+?)(?:\.d)?(?:\.[cm]?[jt]s)?)?$/
/** `styled-system/recipes`: the folder or one of its files. */
const STYLED_RECIPES = /(?:^|\/)styled-system\/recipes(?:\/[\w.-]+)?$/

/**
 * The types v1 `styled-system/tokens` exported that Panda v2 exports from
 * `styled-system/types` instead, under the same names and with the same
 * definitions (v2 `styled-system/types/tokens.d.ts`). v2 `styled-system/tokens`
 * exports only `token`.
 */
export const MOVED_TOKEN_TYPES = new Set([
  'Token',
  'Tokens',
  'ColorPalette',
  'AnimationToken',
  'AspectRatioToken',
  'BlurToken',
  'BorderToken',
  'BreakpointToken',
  'ColorToken',
  'DurationToken',
  'EasingToken',
  'FontSizeToken',
  'FontToken',
  'FontWeightToken',
  'LetterSpacingToken',
  'LineHeightToken',
  'RadiusToken',
  'ShadowToken',
  'SizeToken',
  'SpacingToken',
  'ZIndexToken',
])
/**
 * The exports of v1 `styled-system/types` that Panda v2 doesn't generate,
 * other than `CssProperties` (its own rule) and the names after the factory
 * (`HTMLCerberusProps`, renamed). From Panda 1.x and 2.7 output, and checked
 * against the 2.7 compiler, which has none of them.
 */
export const REMOVED_STYLED_TYPES = new Set([
  'CompositionStyleObject',
  'CssProperty',
  'ExtendableGlobalFontface',
  'ExtendableGlobalStyleObject',
  'ModernCssProperties',
  'Nested',
  'NestedCssProperties',
  'PatternDefaultValue',
  'PatternDefaultValueFn',
  'PatternProperties',
  'PatternProperty',
  'RecipeCompoundVariant',
  'RecipeConfig',
  'RecipeVariantFn',
  'SlotRecipeCompoundVariant',
  'SlotRecipeConfig',
  'SlotRecipeVariantFn',
])
/** The files of v1 `styled-system/types/` that Panda v2 doesn't write. */
const REMOVED_TYPE_FILES = new Set([
  'composition',
  'conditions',
  'csstype',
  'global',
  'parts',
  'prop-type',
  'selectors',
  'static-css',
  'style-props',
  'system-types',
])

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
const TYPES_URL = guide('styled-system-type-changes')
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

/** An expression without the TS and parenthesis wrappers around it. */
const unwrap = (node: any): any =>
  node &&
  (node.type === 'TSAsExpression' ||
    node.type === 'TSSatisfiesExpression' ||
    node.type === 'TSNonNullExpression' ||
    node.type === 'TSTypeAssertion' ||
    node.type === 'ParenthesizedExpression')
    ? unwrap(node.expression)
    : node

/** The text of a string, or of a template with no expressions. */
const staticText = (node: any): string | undefined =>
  isString(node)
    ? node.value
    : node?.type === 'TemplateLiteral' && node.expressions.length === 0
      ? node.quasis[0].value.cooked
      : undefined

const isMember = (node: any) =>
  node?.type === 'MemberExpression' || node?.type === 'OptionalMemberExpression'

/** The name a member expression reads: `a.b`, `a['b']`, `a?.b`. */
const memberName = (node: any): string | undefined =>
  node.computed ? staticText(node.property) : node.property.name

/** The key of an object property or pattern property, when it's static. */
const propertyKey = (property: any): string | undefined =>
  property.computed
    ? staticText(property.key)
    : (property.key?.name ?? staticText(property.key))

/** A JSX attribute value, with `{'dark'}` read as `"dark"`. */
const unquoted = (value: any) =>
  value?.type === 'JSXExpressionContainer' && isString(value.expression)
    ? value.expression
    : value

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

    // data-color-mode="dark" → className="dark", or into the className next
    // to it: className={cx('dark', css(…))}
    /** A new string, quoted like the file's imports. */
    const literal = (value: string) =>
      quotedString(
        j,
        value,
        (root.find(j.ImportDeclaration).nodes()[0]?.source as any)?.extra
          ?.raw[0] ?? "'",
      )
    /** A JSX attribute value as an expression: `"dark"` → `'dark'`. */
    const expressionOf = (value: any): any =>
      isString(value)
        ? literal(value.value)
        : value?.type === 'JSXExpressionContainer' &&
            value.expression.type !== 'JSXEmptyExpression'
          ? value.expression
          : null

    let joiner: string | null | undefined
    /** Every name in the file, so an added `cx` clashes with none of them. */
    let names: Set<string> | undefined
    /**
     * The local name of Panda's `cx` at `site`: the file's own import when it
     * reaches there, else one added from the app's `styled-system/css`.
     * `null` when the codemod can't tell where that is.
     */
    const cxAt = (site: ASTPath<any>): string | null => {
      const own = cxImports().find((local) =>
        resolvesToModule(site, local, false),
      )
      if (own) return own
      if (joiner !== undefined) return joiner
      const source = cssSource()
      if (!source) return (joiner = null)
      names ??= new Set(
        root
          .find(j.Identifier)
          .nodes()
          .map((node: any) => node.name),
      )
      let name = 'cx'
      for (let n = 1; names.has(name); n++) {
        name = n === 1 ? 'pandaCx' : `pandaCx${n}`
      }
      addImport(name, source)
      return (joiner = name)
    }
    /** Local names of `cx` imported (as a value) from `styled-system/css`. */
    const cxImports = () =>
      root
        .find(j.ImportDeclaration)
        .filter(
          (p: ASTPath<any>) =>
            p.node.importKind !== 'type' &&
            STYLED_CSS.test(p.node.source.value),
        )
        .nodes()
        .flatMap((node: any) => node.specifiers ?? [])
        .filter(
          (s: any) =>
            s.type === 'ImportSpecifier' &&
            s.importKind !== 'type' &&
            (s.imported.name ?? s.imported.value) === 'cx',
        )
        .map((s: any) => s.local.name as string)
    /**
     * Where `cx` comes from: next to the file's own imports from
     * `styled-system`, else the folder its Panda config writes.
     */
    const cssSource = (): string | null => {
      const sources: string[] = root
        .find(j.ImportDeclaration)
        .nodes()
        .map((node: any) => node.source.value)
      const css = sources.find((s) => STYLED_CSS.test(s))
      if (css) return css
      for (const source of sources) {
        const match = STYLED_SYSTEM_PREFIX.exec(source)
        if (!match) continue
        const extension = /\.[cm]?[jt]s$/.exec(source)?.[0]
        return `${match[1]}styled-system/css${extension ? `/index${extension}` : ''}`
      }
      const config = context.panda()
      const outdir = config?.outdir
      if (!config || !outdir || path.posix.isAbsolute(outdir)) return null
      const target = path.posix.join(
        path.posix.dirname(config.file),
        outdir,
        'css',
      )
      const relative = path.posix.relative(
        path.posix.dirname(context.file.split(path.sep).join('/')),
        target,
      )
      return relative.startsWith('.') ? relative : `./${relative}`
    }
    const addImport = (name: string, source: string) => {
      const specifier = j.importSpecifier(
        j.identifier('cx'),
        j.identifier(name),
      )
      const imports = root.find(j.ImportDeclaration)
      const same = imports.filter(
        (p: ASTPath<any>) =>
          p.node.source.value === source &&
          p.node.importKind !== 'type' &&
          !(p.node.specifiers ?? []).some(
            (s: any) => s.type === 'ImportNamespaceSpecifier',
          ),
      )
      const text = `import { ${name === 'cx' ? 'cx' : `cx as ${name}`} } from '${source}'`
      if (same.length) {
        const declaration = same.get().node
        declaration.specifiers = [...(declaration.specifiers ?? []), specifier]
        context.edit(lineOf(declaration), '', text)
        return
      }
      const declaration = j.importDeclaration([specifier], literal(source))
      if (imports.length) {
        const last = imports.paths()[imports.length - 1]
        last.insertAfter(declaration)
        context.edit(lineOf(last.node), '', text)
      } else {
        root.find(j.Program).get().node.body.unshift(declaration)
        context.edit(1, '', text)
      }
    }

    root.find(j.JSXOpeningElement).forEach((path: ASTPath<any>) => {
      const attributes: any[] = path.node.attributes
      const mode = attributes.find(
        (a) => a.type === 'JSXAttribute' && a.name.name === 'data-color-mode',
      )
      if (!mode) return
      const line = lineOf(mode)
      const keep = (message: string) =>
        context.flag(line, 'color-mode-class-name', message, COLOR_MODE_URL)
      const className = attributes.find(
        (a) =>
          a.type === 'JSXAttribute' &&
          (a.name.name === 'className' || a.name.name === 'class'),
      )
      // A spread can set className too: over the mode, or under it
      const spread = attributes.some(
        (a, i) =>
          a.type === 'JSXSpreadAttribute' &&
          (!className || i > attributes.indexOf(className)),
      )
      if (spread) {
        keep(
          'data-color-mode is a class in v2, and a spread on this element can set className too. Add the mode (light, dark or system) to the className that renders.',
        )
        return
      }
      const value = unquoted(mode.value)
      if (!className) {
        mode.name = j.jsxIdentifier('className')
        if (value && isString(value))
          mode.value = quotedString(j, value.value, '"')
        context.edit(line, 'data-color-mode', 'className')
        changed = true
        return
      }
      const classValue = unquoted(className.value)
      if (isString(classValue) && value && isString(value)) {
        className.value = quotedString(
          j,
          `${classValue.value} ${value.value}`.trim(),
          '"',
        )
      } else {
        const modeExpression = expressionOf(value)
        const classExpression = expressionOf(classValue)
        const cx = modeExpression && classExpression && cxAt(path)
        if (!cx) {
          keep(
            'data-color-mode is a class in v2. Add the mode (light, dark or system) to className.',
          )
          return
        }
        if (
          classExpression.type === 'CallExpression' &&
          classExpression.callee.type === 'Identifier' &&
          classExpression.callee.name === cx
        ) {
          // className={cx(…)}: the mode joins its arguments
          classExpression.arguments.unshift(modeExpression)
          className.value = j.jsxExpressionContainer(classExpression)
        } else {
          className.value = j.jsxExpressionContainer(
            j.callExpression(j.identifier(cx), [
              modeExpression,
              classExpression,
            ]),
          )
        }
      }
      attributes.splice(attributes.indexOf(mode), 1)
      context.edit(line, 'data-color-mode', 'className')
      changed = true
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
          if (!inClosingTag(ref.path)) {
            context.flag(line, blocked.rule, blocked.message, FACTORY_URL)
          }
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

    if (styledSystemTypes()) changed = true
    if (gradientTagVariant()) changed = true

    /**
     * Panda v2's generated types: the token types move from
     * `styled-system/tokens` to `styled-system/types` (same names and
     * definitions), and the removed names and files are flagged.
     */
    function styledSystemTypes(): boolean {
      let moved = false
      /** `import type { … } from '<prefix>styled-system/types'`, made or found. */
      const typesImports = new Map<string, any>()
      const typesImport = (prefix: string, after: ASTPath<any>) => {
        const source = `${prefix}styled-system/types`
        let declaration = typesImports.get(source)
        if (!declaration) {
          declaration = root
            .find(j.ImportDeclaration, {
              source: { value: source },
              importKind: 'type',
            })
            .paths()[0]?.node
        }
        if (!declaration) {
          declaration = j.importDeclaration([], j.stringLiteral(source), 'type')
          after.insertAfter(declaration)
        }
        typesImports.set(source, declaration)
        return declaration
      }

      root
        .find(j.Node)
        .filter(
          (p: ASTPath<any>) =>
            (p.node.type === 'ImportDeclaration' ||
              p.node.type === 'ExportNamedDeclaration') &&
            typeof p.node.source?.value === 'string',
        )
        .forEach((p: ASTPath<any>) => {
          const source: string = p.node.source.value
          const isImport = p.node.type === 'ImportDeclaration'
          const specifiers: any[] = p.node.specifiers ?? []
          const tokens = STYLED_TOKENS.exec(source)
          if (tokens) {
            const keep: any[] = []
            const move: any[] = []
            for (const s of specifiers) {
              const name: string | undefined = isImport
                ? s.type === 'ImportSpecifier'
                  ? (s.imported.name ?? s.imported.value)
                  : undefined
                : (s.local?.name ?? s.local?.value)
              if (name && MOVED_TOKEN_TYPES.has(name)) move.push(s)
              else {
                if (name === 'TokenCategory') {
                  context.flag(
                    lineOf(s),
                    'token-category-type-removed',
                    "Panda v2 has no TokenCategory type. Write the token categories you need as a union ('colors' | 'spacing' | …), or use keyof Tokens from styled-system/types.",
                    TYPES_URL,
                  )
                }
                keep.push(s)
              }
              if (s.type === 'ImportNamespaceSpecifier')
                flagNamespace(s.local.name, source)
            }
            if (!move.length) return
            const types = `${tokens[1]}styled-system/types`
            if (isImport) {
              const target = typesImport(tokens[1], p)
              for (const s of move) {
                const imported: string = s.imported.name ?? s.imported.value
                const local: string = s.local?.name ?? imported
                if (
                  !target.specifiers.some(
                    (t: any) => (t.local?.name ?? t.imported.name) === local,
                  )
                ) {
                  target.specifiers.push(
                    j.importSpecifier(
                      j.identifier(imported),
                      local === imported ? null : j.identifier(local),
                    ),
                  )
                }
                context.edit(
                  lineOf(s),
                  `${imported} from ${source}`,
                  `${imported} from ${types}`,
                )
              }
              p.node.specifiers = keep
              if (!keep.length) removeStatement(p)
            } else {
              // export type { Token } from 'styled-system/tokens'
              const exported = j.exportNamedDeclaration(
                null,
                move,
                j.stringLiteral(types),
              )
              ;(exported as any).exportKind = 'type'
              for (const s of move) {
                const name: string = s.local?.name ?? s.local?.value
                context.edit(
                  lineOf(s),
                  `${name} from ${source}`,
                  `${name} from ${types}`,
                )
              }
              if (keep.length) {
                p.node.specifiers = keep
                p.insertAfter(exported)
              } else {
                p.replace(exported)
              }
            }
            moved = true
            return
          }

          const typesMatch = STYLED_TYPES.exec(source)
          if (!typesMatch) return
          const file = typesMatch[2]
          if (file && REMOVED_TYPE_FILES.has(file)) {
            const label = `styled-system/types/${file}`
            const [rule, message]: [RuleId, string] =
              file === 'csstype'
                ? [
                    'csstype-import-removed',
                    `Panda v2 doesn't write ${label}. For a CSS property's values, use PropertyValueMap['<property>'] from styled-system/types (Property.TextAlign → PropertyValueMap['textAlign']).`,
                  ]
                : file === 'prop-type'
                  ? [
                      'prop-type-import-removed',
                      `Panda v2 doesn't write ${label}. For the values a style prop takes, tokens included, use SystemProperties['<prop>'] from styled-system/types (UtilityValues['color'] | CssProperties['color'] → SystemProperties['color']).`,
                    ]
                  : [
                      'styled-system-type-removed',
                      `Panda v2 doesn't write ${label}. Import these types from styled-system/types, which exports most of them, and replace the ones it doesn't.`,
                    ]
            context.flag(lineOf(p.node), rule, message, TYPES_URL)
            return
          }
          for (const s of specifiers) {
            const name: string | undefined = isImport
              ? s.type === 'ImportSpecifier'
                ? (s.imported.name ?? s.imported.value)
                : undefined
              : (s.local?.name ?? s.local?.value)
            if (name === 'CssProperties') {
              context.flag(
                lineOf(s),
                'css-properties-type-removed',
                "Panda v2's styled-system/types has no CssProperties. For a CSS property's values, use PropertyValueMap['<property>']; for the values a style prop takes, tokens included, use SystemProperties['<prop>'] or SystemStyleObject. All come from styled-system/types.",
                TYPES_URL,
              )
            } else if (name && REMOVED_STYLED_TYPES.has(name)) {
              context.flag(
                lineOf(s),
                'styled-system-type-removed',
                `Panda v2's styled-system/types has no ${name}. Recipe and pattern config types come from @pandacss/dev; for style objects use SystemStyleObject.`,
                TYPES_URL,
              )
            }
          }
        })
      return moved
    }

    /** `tokens.ColorToken` through `import * as tokens from 'styled-system/tokens'`. */
    function flagNamespace(local: string, source: string) {
      for (const ref of findReferences(j, root, local)) {
        const parent = ref.path.parent?.node
        const name: string | undefined =
          parent?.type === 'TSQualifiedName' && ref.path.name === 'left'
            ? parent.right.name
            : undefined
        if (!name || !(MOVED_TOKEN_TYPES.has(name) || name === 'TokenCategory'))
          continue
        context.flag(
          lineOf(parent),
          'styled-system-type-removed',
          `Panda v2's ${source} exports only token: import the ${name} type from styled-system/types.`,
          TYPES_URL,
        )
      }
    }

    /**
     * `TagVariant['gradient']` → `GradientTagVariant['gradient']`: v2 moved
     * the gradients to the `gradientTag` recipe, with the same values
     * (`styled-system/recipes/gradient-tag.d.ts`). The same for
     * `TagVariantProps`.
     */
    function gradientTagVariant(): boolean {
      let renamed = false
      root
        .find(j.ImportDeclaration)
        .filter((p: ASTPath<any>) => STYLED_RECIPES.test(p.node.source.value))
        .forEach((p: ASTPath<any>) => {
          const specifiers: any[] = p.node.specifiers ?? []
          for (const s of [...specifiers]) {
            if (s.type !== 'ImportSpecifier') continue
            const imported: string = s.imported.name ?? s.imported.value
            if (imported !== 'TagVariant' && imported !== 'TagVariantProps')
              continue
            const next = `Gradient${imported}`
            const local: string = s.local.name
            const indexed = findReferences(j, root, local).filter((ref) => {
              const reference = ref.path.parent?.node
              const access = ref.path.parent?.parent?.node
              const index = access?.indexType
              return (
                reference?.type === 'TSTypeReference' &&
                access?.type === 'TSIndexedAccessType' &&
                access.objectType === reference &&
                index?.type === 'TSLiteralType' &&
                index.literal.value === 'gradient'
              )
            })
            if (!indexed.length) continue
            const existing = specifiers.find(
              (t: any) =>
                t.type === 'ImportSpecifier' &&
                (t.imported.name ?? t.imported.value) === next,
            )
            let nextLocal: string = existing?.local.name ?? next
            if (!existing) {
              if (moduleBindings(j, root).has(next)) continue
              specifiers.splice(
                specifiers.indexOf(s) + 1,
                0,
                j.importSpecifier(j.identifier(next)),
              )
              nextLocal = next
            }
            for (const ref of indexed) {
              ref.path.node.name = nextLocal
              context.edit(
                lineOf(ref.path.node),
                `${imported}['gradient']`,
                `${next}['gradient']`,
              )
            }
            renamed = true
          }
          if (renamed) {
            p.node.specifiers = specifiers.filter(
              (s: any) =>
                s.type !== 'ImportSpecifier' ||
                !['TagVariant', 'TagVariantProps'].includes(
                  s.imported.name ?? s.imported.value,
                ) ||
                findReferences(j, root, s.local.name).length > 0,
            )
          }
        })
      return renamed
    }

    // The mode set from JS through the dataset: el.dataset.colorMode = mode
    // is data-color-mode, though no string names it. A line flagged here
    // isn't flagged again for a string on it.
    const colorModeLines = new Set<number>()
    /** The scopes that declare each name bound to a dataset. */
    const datasets = new Map<string, Set<unknown>>()
    const isDataset = (node: any, scope: any): boolean => {
      node = unwrap(node)
      if (isMember(node)) return memberName(node) === 'dataset'
      return (
        node?.type === 'Identifier' &&
        Boolean(datasets.get(node.name)?.has(scope?.lookup(node.name)))
      )
    }
    const bindDataset = (p: ASTPath<any>, id: any) => {
      if (id?.type === 'AssignmentPattern') id = id.left
      if (id?.type !== 'Identifier') return
      const scope = p.scope?.lookup(id.name)
      if (!datasets.has(id.name)) datasets.set(id.name, new Set())
      datasets.get(id.name)?.add(scope)
    }
    // const ds = el.dataset, const { dataset } = el
    root.find(j.VariableDeclarator).forEach((p: ASTPath<any>) => {
      const { id, init } = p.node
      if (id.type === 'Identifier' && isMember(unwrap(init))) {
        if (memberName(unwrap(init)) === 'dataset') bindDataset(p, id)
      } else if (id.type === 'ObjectPattern') {
        for (const property of id.properties) {
          if (propertyKey(property) === 'dataset')
            bindDataset(p, property.value)
        }
      }
    })
    const namesColorMode = (node: any) =>
      staticText(node) === 'colorMode' ||
      (node?.type === 'ObjectExpression' &&
        node.properties.some((p: any) => propertyKey(p) === 'colorMode'))
    root.find(j.Node).forEach((p: ASTPath<any>) => {
      const node = p.node
      const parent = p.parent?.node
      const scope = p.scope
      const found =
        // el.dataset.colorMode, el.dataset['colorMode'], ds?.colorMode
        (isMember(node) &&
          memberName(node) === 'colorMode' &&
          isDataset(node.object, scope)) ||
        // const { colorMode } = el.dataset, ({ dataset: { colorMode } } = el)
        (node.type === 'ObjectPattern' &&
          node.properties.some((q: any) => propertyKey(q) === 'colorMode') &&
          ((parent?.type === 'VariableDeclarator' &&
            p.name === 'id' &&
            isDataset(parent.init, scope)) ||
            (parent?.type === 'AssignmentExpression' &&
              p.name === 'left' &&
              isDataset(parent.right, scope)) ||
            ((parent?.type === 'ObjectProperty' ||
              parent?.type === 'Property') &&
              p.name === 'value' &&
              propertyKey(parent) === 'dataset'))) ||
        // 'colorMode' in el.dataset
        (node.type === 'BinaryExpression' &&
          node.operator === 'in' &&
          staticText(node.left) === 'colorMode' &&
          isDataset(node.right, scope)) ||
        // Object.assign(el.dataset, { colorMode }), Reflect.get(ds, 'colorMode')
        ((node.type === 'CallExpression' ||
          node.type === 'OptionalCallExpression') &&
          node.arguments.some((a: any) => isDataset(a, scope)) &&
          node.arguments.some(namesColorMode))
      if (!found) return
      colorModeLines.add(lineOf(node))
      context.flag(
        lineOf(node),
        'color-mode-dataset',
        "dataset.colorMode is the data-color-mode attribute, which v2 doesn't read. Set the light, dark or system class instead (classList).",
        COLOR_MODE_URL,
      )
    })
    const flagColorModeString = (node: any) => {
      if (colorModeLines.has(lineOf(node))) return
      colorModeLines.add(lineOf(node))
      context.flag(
        lineOf(node),
        'color-mode-string',
        "This string names data-color-mode, which v2 doesn't set. Use the light, dark or system class.",
        COLOR_MODE_URL,
      )
    }

    // Font variables in strings and template chunks, and .mjs paths into
    // styled-system in strings
    root.find(j.Node).forEach((path: ASTPath<any>) => {
      const node = path.node
      if (isString(node)) {
        if (
          node.value.includes('data-color-mode') &&
          path.parent?.node.type !== 'JSXAttribute'
        ) {
          flagColorModeString(node)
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
        // `[data-color-mode=${mode}] &`
        if (node.value.raw.includes('data-color-mode'))
          flagColorModeString(node)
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
    'styled-system-type-changes',
  ],
  description:
    'Theme and color mode conditions, data-color-mode → className, cerberus → styled, font variables (JS, CSS, SCSS), styled-system .mjs paths → .js, token types → styled-system/types',
  accepts: (file) => scripts.accepts(file) || /\.(?:css|scss|html)$/.test(file),
  apply(source, context) {
    if (/\.(?:css|scss)$/.test(context.file)) return stylesheet(source, context)
    if (/\.html$/.test(context.file)) return html(source, context)
    return scripts.apply(source, context)
  },
}
