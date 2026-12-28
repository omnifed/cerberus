/**
 * Generates `packages/codemod/src/guided/preview-styles.ts`: the real recipe
 * styles behind the codemod's before/after previews.
 *
 * It compiles the presets of v1.9.0 (from its git tag) and of this checkout
 * with Panda, then keeps only the classes the scenes render and the tokens
 * those use, in light and dark mode.
 *
 *   node scripts/src/codemod-previews/index.mjs [--check]
 *
 * Run it after changing a recipe the scenes draw (Tag, Field, Accordion,
 * Admonition). `--check` only compares.
 */
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '../../..')
const PRESET = path.join(ROOT, 'packages/panda-preset')
const OUTPUT = path.join(ROOT, 'packages/codemod/src/guided/preview-styles.ts')
const require = createRequire(path.join(PRESET, 'package.json'))
const postcss = require('postcss')

/** The classes the scenes use, without their gradients. */
const CLASSES =
  /^(?:tag|grad-tag|closable-tag|field__(?:root|label|helperText|inputRoot|input)(?:--size_md)?|input__(?:root|input)(?:--size_md)?|accordion__\w+(?:--size_sm)?|admonition__\w+(?:--(?:palette_info|usage_filled))?|icon-btn(?:--(?:size_sm|shape_circle|usage_\w+|palette_(?:action|danger|info|success|warning|secondaryAction)|compound__palette_danger\w+))?)$/
const TAG = /^(?:tag|grad-tag|closable-tag)--/

const CONFIG = (presets) => `
import { defineConfig } from '@pandacss/dev'
import { createCerberusPreset } from '@cerberus/panda-preset'
const recipes = Object.fromEntries(
  ${JSON.stringify(presets.recipes)}.map((name) => [name, ['*']]),
)
export default defineConfig({
  presets: [${presets.base ? `'@pandacss/preset-base', ` : ''}createCerberusPreset()],
  include: ['./src/**/*.tsx'],
  outdir: 'styled-system',
  staticCss: { recipes },
})
`

/** Compile a version's preset to CSS, in a folder of its own. */
function compile(version, dir) {
  const modules = path.join(dir, 'node_modules')
  mkdirSync(path.join(dir, 'src'), { recursive: true })
  mkdirSync(path.join(modules, '@cerberus'), { recursive: true })
  for (const name of [
    'panda-preset',
    'tokens',
    'preset-cerberus-theme',
    'figma',
  ]) {
    const to = path.join(modules, '@cerberus', name)
    mkdirSync(to)
    if (version.tag) {
      const archive = execFileSync(
        'git',
        ['archive', `${version.tag}:packages/${name}`],
        { cwd: ROOT, maxBuffer: 1 << 28 },
      )
      execFileSync('tar', ['-xf', '-', '-C', to], { input: archive })
    } else {
      const from = path.join(ROOT, 'packages', name)
      for (const entry of readdirSync(from)) {
        if (/^(?:node_modules|dist|build|\.env.*)$/.test(entry)) continue
        cpSync(path.join(from, entry), path.join(to, entry), {
          recursive: true,
        })
      }
    }
  }
  for (const scope of ['@pandacss', '@ark-ui']) {
    mkdirSync(path.join(modules, scope), { recursive: true })
    const from = path.join(PRESET, 'node_modules', scope)
    for (const name of readdirSync(from)) {
      symlinkSync(
        realpathSync(path.join(from, name)),
        path.join(modules, scope, name),
      )
    }
  }
  writeFileSync(path.join(dir, 'panda.config.ts'), CONFIG(version))
  writeFileSync(path.join(dir, 'src/empty.tsx'), 'export {}\n')
  execFileSync(
    process.execPath,
    [
      path.join(modules, '@pandacss/dev/bin.js'),
      'cssgen',
      '--outfile',
      'out.css',
    ],
    { cwd: dir, stdio: 'pipe' },
  )
  return readFileSync(path.join(dir, 'out.css'), 'utf8')
}

const VARIABLE = /var\((--[\w-]+)/g

/** The rules the scenes need, and the tokens in them by color mode. */
function prune(css) {
  const root = postcss.parse(css)
  const tokens = { base: new Map(), light: new Map(), dark: new Map() }
  const set = (into, rule) =>
    rule.walkDecls(/^--/, (decl) => {
      if (decl.parent === rule) into.set(decl.prop, decl.value)
    })
  root.walkRules((rule) => {
    if (rule.parent.type === 'atrule' && rule.parent.name === 'media') return
    const selectors = rule.selectors
    // v2 scopes a color mode: `@scope (.dark) to (…) { [theme]:where(:scope) }`
    const scope =
      rule.parent.type === 'atrule' && rule.parent.name === 'scope'
        ? /^\(\.(light|dark)\)/.exec(rule.parent.params)?.[1]
        : undefined
    if (scope) {
      if (selectors.includes('[data-panda-theme=cerberus]:where(:scope)')) {
        set(tokens[scope], rule)
      }
    } else if (
      selectors.some((s) => /^:where\(:root, ?:host\)$|^:root$/.test(s))
    ) {
      set(tokens.base, rule)
    } else if (selectors.includes('[data-panda-theme=cerberus]')) {
      set(tokens.base, rule)
    } else if (selectors.includes('[data-panda-theme=cerberus].dark')) {
      set(tokens.dark, rule)
    } else if (selectors.includes('[data-panda-theme=cerberus].light')) {
      set(tokens.light, rule)
    }
  })

  const kept = []
  const wanted = (selector) => {
    const names = [...selector.matchAll(/\.((?:\\.|[\w-])+)/g)].map((m) =>
      m[1].replaceAll('\\', ''),
    )
    return (
      names.length > 0 &&
      names.every((name) => CLASSES.test(name) || TAG.test(name))
    )
  }
  root.walkAtRules('layer', (layer) => {
    // Slot recipes are in a layer of their own, inside the recipes' one
    if (layer.params !== 'recipes' && layer.params !== 'recipes.slots') return
    layer.walkRules((rule) => {
      if (rule.parent.type === 'rule') return
      const selectors = rule.selectors.filter(wanted)
      if (!selectors.length) return
      let node = rule.clone({ selectors })
      for (let p = rule.parent; p !== layer; p = p.parent) {
        const wrapper = p.clone({ nodes: [] })
        wrapper.append(node)
        node = wrapper
      }
      if (layer.params === 'recipes.slots') {
        const slots = postcss.atRule({ name: 'layer', params: 'slots' })
        slots.append(node)
        node = slots
      }
      kept.push(node)
    })
  })
  const output = postcss.root()
  // Each version's own order of the layers
  output.append({
    name: 'layer',
    params: 'base, slots, variants, compound_variants',
  })
  output.append({
    name: 'layer',
    params: 'slots.base, slots.variants, slots.compound_variants',
  })
  for (const node of kept) output.append(node)

  // A palette class defines every token of its palette: keep the ones read
  const read = new Set()
  for (let size = -1; size !== read.size;) {
    size = read.size
    output.walkDecls((decl) => {
      if (decl.prop.startsWith('--') && !read.has(decl.prop)) return
      for (const [, name] of decl.value.matchAll(VARIABLE)) read.add(name)
    })
  }
  output.walkDecls(/^--/, (decl) => {
    if (!read.has(decl.prop)) decl.remove()
  })
  output.walkRules((rule) => {
    if (!rule.nodes.length) rule.remove()
  })

  const used = new Set()
  const need = (text) => {
    for (const [, name] of text.matchAll(VARIABLE)) {
      if (used.has(name)) continue
      used.add(name)
      for (const map of Object.values(tokens)) {
        if (map.has(name)) need(map.get(name))
      }
    }
  }
  need(output.toString())
  need(
    'var(--colors-page-surface-initial) var(--colors-page-text-initial) var(--colors-page-text-100) var(--colors-page-border-initial)',
  )
  const block = (map) =>
    [...map]
      .filter(([name]) => used.has(name))
      .map(([name, value]) => `${name}:${value}`)
      .join(';')
  const min = output
    .toString()
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*\n\s*/g, '')
    .replace(/\s*([{};,])\s*/g, '$1')
    .replace(/: /g, ':')
  return {
    css: `:host{${block(tokens.base)}}:host(.light){${block(tokens.light)}}:host(.dark){${block(tokens.dark)}}${min}`,
    tokens,
  }
}

/** A token's final value in dark mode, which the terminal sketches use. */
function resolve(tokens, name) {
  const value = tokens.dark.get(name) ?? tokens.base.get(name)
  const next = /^var\((--[\w-]+)\)$/.exec(value ?? '')
  return next ? resolve(tokens, next[1]) : value
}

function sketchColors(v1, v2) {
  const hex = (tokens, token) => {
    const value = resolve(tokens, `--colors-${token}`)
    if (!/^#[\da-f]{6}$/i.test(value ?? '')) {
      throw new Error(`${token} is ${value}, not a six-digit hex color`)
    }
    return value.toLowerCase()
  }
  const gradients = {}
  for (const name of v2.base.keys()) {
    const match = /^--colors-gradient-(.+)-start$/.exec(name)
    if (!match) continue
    gradients[match[1]] = ['start', 'end', 'text'].map((part) =>
      hex(v2, `gradient-${match[1]}-${part}`),
    )
  }
  const palettes = {}
  for (const name of ['page', 'info', 'success', 'warning', 'danger']) {
    palettes[name] = {
      bg: hex(v1, `${name}-surface-200`),
      text: hex(v1, `${name}-text-200`),
      border: hex(v1, `${name}-border-initial`),
    }
  }
  const closable = {
    secondaryAction: [
      'secondary-action-bg-initial',
      'action-text-inverse',
      'secondary-action-border-initial',
    ],
    page: ['page-bg-100', 'action-text-inverse', 'page-border-200'],
    danger: ['danger-surface-100', 'danger-text-100', 'danger-border-initial'],
  }
  return {
    gradients,
    palettes,
    closable: Object.fromEntries(
      Object.entries(closable).map(([name, [bg, text, border]]) => [
        name,
        { bg: hex(v2, bg), text: hex(v2, text), border: hex(v2, border) },
      ]),
    ),
    page: {
      bg: hex(v2, 'page-surface-initial'),
      text: hex(v2, 'page-text-initial'),
      muted: hex(v2, 'page-text-100'),
      border: hex(v2, 'page-border-initial'),
    },
  }
}

const temp = mkdtempSync(path.join(tmpdir(), 'codemod-previews-'))
try {
  const shared = [
    'tag',
    'field',
    'input',
    'accordion',
    'admonition',
    'iconButton',
  ]
  const v1 = prune(
    compile(
      { tag: 'v1.9.0', base: true, recipes: shared },
      path.join(temp, 'v1'),
    ),
  )
  const v2 = prune(
    compile(
      { recipes: [...shared, 'gradientTag', 'closableTag'] },
      path.join(temp, 'v2'),
    ),
  )
  const content = `/**
 * Generated by scripts/src/codemod-previews/index.mjs: don't edit.
 *
 * The v1.9.0 and v2 recipe styles that the previews render, and the colors
 * (Cerberus theme, dark mode) that the terminal sketches use.
 */
export const V1_CSS: string = ${JSON.stringify(v1.css)}

export const V2_CSS: string = ${JSON.stringify(v2.css)}

export interface BoxColors {
  bg: string
  text: string
  border: string
}

export const SKETCH_COLORS: {
  /** Start, end and text. */
  gradients: Record<string, [string, string, string]>
  palettes: Record<string, BoxColors>
  closable: Record<string, BoxColors>
  page: { bg: string; text: string; muted: string; border: string }
} = ${JSON.stringify(sketchColors(v1.tokens, v2.tokens), null, 2)}
`
  const current = existsSync(OUTPUT) ? readFileSync(OUTPUT, 'utf8') : ''
  // The formatter may have touched the file: compare without its spacing
  const same = (text) => text.replace(/[\s'",;]/g, '')
  if (process.argv.includes('--check')) {
    if (same(current) !== same(content)) {
      console.error(
        'preview-styles.ts is out of date: run node scripts/src/codemod-previews/index.mjs',
      )
      process.exitCode = 1
    }
  } else {
    writeFileSync(OUTPUT, content)
    console.log(
      `Wrote ${path.relative(ROOT, OUTPUT)} (${content.length} bytes)`,
    )
  }
} finally {
  rmSync(temp, { recursive: true, force: true })
}
