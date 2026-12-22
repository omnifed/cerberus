/**
 * The browser half of the previews: one HTML page with every open choice,
 * drawn with the recipe styles of v1.9.0 and v2. Each sample sits in its own
 * shadow root, so the two versions' styles can't mix.
 *
 * It's static and self-contained: no scripts from anywhere, no network.
 */
import type { Choice, ChoiceOption } from './choices'
import { V1_CSS, V2_CSS } from './preview-styles'
import { SCENES, sceneValues, type SceneId, type SceneValues } from './scenes'

const escape = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

/** A class name part from the app's code: only what a variant can be. */
const variant = (value: string) => value.replace(/[^\w-]/g, '')

const CLOSE =
  '<svg width="16" height="16" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M17.4 16 24 9.4 22.6 8 16 14.6 9.4 8 8 9.4 14.6 16 8 22.6 9.4 24 16 17.4 22.6 24 24 22.6z"/></svg>'
const chevron = (size: number) =>
  `<svg class="accordion__itemIndicator" width="${size}" height="${size}" style="width:${size}px;height:${size}px" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16 22 6 12l1.4-1.4 8.6 8.6 8.6-8.6L26 12z"/></svg>`

const iconButton = (palette: string, usage: string, style = '') =>
  `<button type="button" aria-label="Close tag" tabindex="-1" class="icon-btn icon-btn--palette_${palette} icon-btn--usage_${usage} icon-btn--size_sm icon-btn--shape_circle icon-btn--compound__palette_${palette}__usage_${usage}" style="${style}">${CLOSE}</button>`

const filledTag = (values: SceneValues) => {
  const palette = variant(values.palette)
  return `<span data-palette="${palette}" class="tag tag--palette_${palette} tag--usage_filled tag--shape_pill">${escape(values.text)}</span>`
}

const closable =
  (palette: string) =>
  ({ text }: SceneValues) =>
    `<span data-palette="${palette}" class="closable-tag closable-tag--palette_${palette} closable-tag--usage_filled closable-tag--compound__palette_${palette}__usage_filled">${escape(text)}${iconButton(palette === 'danger' ? 'danger' : 'action', 'ghost', 'aspect-ratio:1;height:100%;width:auto')}</span>`

const input =
  '<div class="field__inputRoot"><input class="field__input field__input--size_md" tabindex="-1" aria-label="Sample" /></div>'
const field = (rows: string) =>
  `<div class="field__root" style="width:260px">${rows}</div>`
const fieldLabel = (text: string, mark = '') =>
  `<label class="field__label">${escape(text)}${mark ? `<span data-part="required-indicator">${mark}</span>` : ''}</label>`

const accordion = (size: number) => (values: SceneValues) =>
  `<div class="accordion__root accordion__root--size_sm" style="width:300px">${[
    values.heading,
    values.second,
  ]
    .map(
      (text) =>
        `<div class="accordion__item"><button type="button" tabindex="-1" class="accordion__itemTrigger" data-part="item-trigger" data-indicator-position="end">${escape(text)}${chevron(size)}</button></div>`,
    )
    .join('')}</div>`

/** Every slot of a slot recipe carries the variants. */
const admonitionSlot = (slot: string) =>
  `admonition__${slot} admonition__${slot}--palette_info admonition__${slot}--usage_filled`
const admonition = (rows: string) =>
  `<div class="${admonitionSlot('root')}" style="width:320px"><div>${rows}</div></div>`
const heading = (text: string) =>
  `<p class="${admonitionSlot('heading')}">${escape(text)}</p>`
const description = (html: string) =>
  `<div class="${admonitionSlot('description')}">${html}</div>`

type Html = (values: SceneValues) => string

/** The same looks as the terminal scenes (a test keeps them in step). */
export const SCENE_HTML: Record<
  SceneId,
  { before: Html; looks: Record<string, Html> }
> = {
  'tag-gradient': {
    before: (values) => {
      const palette = variant(values.palette)
      return `<span data-palette="${palette}" class="tag tag--palette_${palette} tag--usage_filled tag--shape_pill tag--gradient_${variant(values.gradient)}">${escape(values.text)}</span>`
    },
    looks: {
      outlined: (values) => {
        const gradient = variant(values.gradient)
        return `<span class="grad-tag grad-tag--gradient_${gradient} grad-tag--usage_outlined grad-tag--shape_pill grad-tag--compound__gradient_${gradient}__usage_outlined">${escape(values.text)}</span>`
      },
      filled: ({ gradient, text }) =>
        `<span class="grad-tag grad-tag--gradient_${variant(gradient)} grad-tag--shape_pill">${escape(text)}</span>`,
    },
  },
  'tag-closable': {
    before: (values) => {
      const palette = variant(values.palette)
      return `<span data-palette="${palette}" class="tag tag--palette_${palette} tag--usage_filled tag--shape_pill" style="padding-inline-end:0">${escape(values.text)}${iconButton(palette, 'filled')}</span>`
    },
    looks: {
      secondaryAction: closable('secondaryAction'),
      page: closable('page'),
      danger: closable('danger'),
      plain: filledTag,
    },
  },
  'field-required': {
    before: ({ label }) => field(fieldLabel(label, '(required)') + input),
    looks: {
      star: ({ label }) => field(fieldLabel(label, '*') + input),
      required: ({ label }) => field(fieldLabel(label, '(required)') + input),
    },
  },
  'field-label': {
    before: ({ label }) => field(input + fieldLabel(label)),
    looks: {
      above: ({ label }) => field(fieldLabel(label) + input),
      kept: ({ label }) => field(input + fieldLabel(label)),
    },
  },
  'accordion-chevron': {
    before: accordion(24),
    looks: { small: accordion(16), large: accordion(24) },
  },
  'admonition-heading': {
    before: ({ heading: title, text }) =>
      admonition(description(escape(text) + heading(title))),
    looks: {
      above: ({ heading: title, text }) =>
        admonition(heading(title) + description(escape(text))),
      kept: ({ heading: title, text }) =>
        admonition(description(escape(text) + heading(title))),
    },
  },
}

const sample = (version: 'v1' | 'v2', html: string) =>
  `<div class="stage"><div class="sample dark"><template shadowrootmode="open"><style data-version="${version}"></style><div class="canvas">${html}</div></template></div></div>`

// In a layer before the recipes', which would lose to unlayered styles
const CANVAS =
  '@layer reset{.canvas{align-items:center;color:var(--colors-page-text-initial);display:flex;font-family:Poppins,ui-sans-serif,system-ui,sans-serif;font-size:1rem;justify-content:center;min-height:148px;padding:24px}*{box-sizing:border-box}button,input{font:inherit;color:inherit;background:none;border:0}p{margin:0}:host{background:var(--colors-page-surface-initial);display:block}}'

function choiceSection(choice: Choice, index: number, total: number): string {
  const places = choice.sites.length
  const card = (
    title: string,
    tag: string,
    detail: string,
    body: string,
    mark = false,
  ) =>
    `<article class="card${mark ? ' pick' : ''}"><header><h3>${escape(title)}</h3><span>${tag}</span></header>${body}<p>${escape(detail)}</p></article>`
  const code = (text: string) =>
    `<div class="stage"><pre>${escape(text)}</pre></div>`
  const { preview } = choice
  const values =
    'scene' in preview
      ? sceneValues(
          SCENES[preview.scene],
          choice.sites.find((s) => Object.keys(s.values ?? {}).length)?.values,
        )
      : {}
  const before =
    'scene' in preview
      ? sample('v1', SCENE_HTML[preview.scene].before(values))
      : code(preview.before)
  const after = (option: ChoiceOption) =>
    'scene' in preview
      ? sample(
          'v2',
          SCENE_HTML[preview.scene].looks[option.look ?? option.id](values),
        )
      : code(option.after ?? '')
  return `<section>
<div class="eyebrow">Choice ${index + 1} of ${total}<i></i>${places} ${places === 1 ? 'place' : 'places'}</div>
<h2>${escape(choice.title)}</h2>
<p class="why">${escape(choice.why)}</p>
<div class="grid">${card('Before', 'v1.9', 'How it renders today.', before)}${choice.options
    .map((option) =>
      card(
        option.label,
        option.recommended ? 'v2 · recommended' : 'v2',
        option.detail,
        after(option),
        option.recommended,
      ),
    )
    .join('')}</div>
</section>`
}

/** The page for the open choices. */
export function previewPage(choices: Choice[], app: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Cerberus v2 choices</title>
<style>
:root{color-scheme:dark;--bg:#0e0d0c;--text:#f4f3f2;--sub:#b4b3b2;--muted:#8f8d8b;--rule:#373431;--surface:#1b1a19;--a20:#fbeddb;--a50:#f0b86f;--a70:#bd853c;--a90:#5e431e}
*{box-sizing:border-box;margin:0}
body{background:var(--bg);color:var(--text);font:400 16px/1.6 ui-sans-serif,system-ui,sans-serif;padding:0 clamp(20px,5vw,72px) 96px}
main{margin:0 auto;max-width:1240px}
.top{align-items:center;border-bottom:1px solid var(--rule);display:flex;flex-wrap:wrap;gap:12px 24px;justify-content:space-between;margin:0 auto;max-width:1240px;padding:24px 0}
.brand{color:var(--sub);font-size:.875rem}
.brand b{color:var(--text);font-weight:600}
.modes{border:1px solid var(--rule);border-radius:999px;display:flex;padding:3px}
.modes label{border-radius:999px;color:var(--sub);cursor:pointer;font-size:.8125rem;padding:4px 14px}
.modes input{opacity:0;position:absolute}
.modes label:has(:checked){background:var(--a50);color:#201507}
.modes label:has(:focus-visible){outline:2px solid var(--a20);outline-offset:2px}
section{padding:64px 0 8px}
.eyebrow{align-items:center;color:var(--a50);display:flex;font-size:.875rem;gap:14px}
.eyebrow i{background:radial-gradient(circle,var(--a70) 1px,transparent 1.2px) 0 50%/8px 4px repeat-x;flex:0 0 72px;height:4px}
h2{font-size:clamp(1.75rem,3.4vw,2.75rem);font-weight:600;letter-spacing:-.025em;line-height:1.1;margin:14px 0 12px;text-wrap:balance}
.why{color:var(--sub);max-width:62ch}
.grid{display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));margin-top:32px}
.card{background:var(--surface);border:1px solid var(--rule);border-radius:14px;overflow:hidden}
.card.pick{border-color:var(--a70)}
.card header{align-items:baseline;display:flex;gap:12px;justify-content:space-between;padding:14px 18px}
.card h3{font-size:1rem;font-weight:600}
.card header span{color:var(--muted);font-size:.8125rem;white-space:nowrap}
.card.pick header span{color:var(--a50)}
.card p{color:var(--sub);font-size:.875rem;padding:14px 18px 18px}
.stage{min-height:148px}
pre{background:#121110;color:var(--a20);font:400 .8125rem/1.6 ui-monospace,monospace;min-height:148px;overflow:auto;padding:18px}
footer{color:var(--muted);font-size:.875rem;margin-top:64px}
</style>
</head>
<body>
<div class="top"><div class="brand"><b>cerberus</b> codemod · ${escape(app)}</div>
<div class="modes" role="radiogroup" aria-label="Color mode"><label><input type="radio" name="mode" value="dark" checked />Dark</label><label><input type="radio" name="mode" value="light" />Light</label></div></div>
<main>
${choices.map((choice, i) => choiceSection(choice, i, choices.length)).join('\n')}
<footer>Drawn with the Cerberus v1.9 and v2 recipes and the Cerberus theme. Your theme, fonts and own styles can change the result. Go back to the terminal to choose.</footer>
</main>
<script>
const css = { v1: ${scriptString(V1_CSS)}, v2: ${scriptString(V2_CSS)} }
const canvas = ${scriptString(CANVAS)}
for (const el of document.querySelectorAll('.sample')) {
  const style = el.shadowRoot.querySelector('[data-version]')
  style.textContent = canvas + css[style.dataset.version]
}
for (const input of document.querySelectorAll('[name=mode]')) {
  input.addEventListener('change', () => {
    for (const el of document.querySelectorAll('.sample')) {
      el.classList.remove('light', 'dark')
      el.classList.add(input.value)
    }
  })
}
</script>
</body>
</html>
`
}

/** A string literal that can't end the script element it's in. */
const scriptString = (text: string) =>
  JSON.stringify(text).replaceAll('<', '\\u003c')
