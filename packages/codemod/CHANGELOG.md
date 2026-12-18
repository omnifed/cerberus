# @cerberus-design/codemod

## 2.1.0

### Minor Changes

- ecce63e: Add `@cerberus-design/codemod`, which moves a Cerberus v1 (`1.9.x`)
  app to v2. Run `npx @cerberus-design/codemod@2 v2 ./src --dry-run` to preview.
  It has four transforms: `v2/imports` (component namespaces, renamed exports
  and prop types, moved deep imports, `<MenuTrigger>` →
  `<Menu.Trigger asChild>`, and the v1 object members that changed meaning),
  `v2/config` (`designSystem` instead of the Cerberus preset, and no `clean`
  key, which Panda v2 dropped for `panda codegen --clean`), `v2/styling` (theme
  and color-mode conditions, `data-color-mode`, the `styled` factory, font
  variables in JS, CSS and SCSS, paths to `styled-system` `.mjs` files → `.js`)
  and `v2/props` (button shape, Tabs, `DialogProvider`, `<Text as>`, variants
  that moved to the root such as `<Dialog size>` → `<Dialog.Root size>` and
  Collapsible `effect`, the `Slider.Thumbs` props v2 dropped,
  `Accordion.ItemGroup` `size` → `<Accordion size>`, and Table part `decoration`
  and `size` → `<Table>`, where they apply; v1 parts ignored them). `Admonition`
  `icon={X}` becomes an `<Admonition.Indicator>{X}</Admonition.Indicator>` child
  when `X` is always truthy or nullish, so v2 shows what v1 did. It also flags
  imports of Panda v1 spec files (`styled-system/specs/recipes.json`), closable
  Tag palettes and Tag usages it can't check because they aren't literals, a
  gradient `Tag` whose `usage` is set (or may be set by a spread) to something
  other than `"outlined"` (`usage` is optional there), an `Admonition` `icon` it
  can't move (one that may be `false`, `0` or `''`, next to an Indicator child,
  a spread or a `children` prop), and a `status` passed to the `fileStatus`
  recipe. It doesn't change `.mdx` files, but lists the ones that import
  Cerberus. It is tested end to end on the 525 `docs/examples` of Cerberus
  1.9.0: after the run they type-check against v2, apart from the flagged code
  and the stricter types the migration guide lists.

  Spots that need a person get a
  `// TODO(cerberus-v2): <what to do> <guide link> [<rule id>]` comment above
  the line (`{/* … */}` between JSX children, `/* … */` in CSS and SCSS,
  `<!-- … -->` in HTML) and are listed as "Needs a decision". Running it again
  is safe: it changes nothing, adds no TODO twice and reports the TODOs still in
  your code. It writes every changed file or none: if one can't be written,
  nothing is, and the summary and report say why. `--report <file>` writes a
  JSON report (`reportVersion` 1) with a `status` for CI, whether the changes
  were `written`, the MDX files it didn't change (`unscanned`), every flag with
  its rule id, file, line and comment, every edit, and the next steps from the
  migration guide.

  In a terminal it runs as an interactive app: a preflight (git tree, installed
  Cerberus version, files that import it), a checklist of transforms with the
  edits and files each one would change (`d` previews the diff; while the
  preflight scans, a progress bar fills and the checklist stays sealed, so keys
  wait until the scan is done), a run with a progress bar per transform and a
  live feed of the rewrites, and a summary with the decisions, the next steps
  and keys to copy the commands, open the report or open the guide. `--yes` and
  `--transforms` skip the checklist, and ctrl+c during a run stops it before
  anything is written. The app writes `./cerberus-v2-report.json` unless
  `--report` names another file. It shows 24-bit, 256 or 16 colors, whichever
  the terminal supports. `--plain`, CI, `NO_COLOR` or a non-terminal output keep
  the plain text output, which writes a report only with `--report`. The
  codemod's own reports don't count as uncommitted changes, and piped output
  (`… | head`) stops quietly when the reader closes it. It needs Node 22 or
  newer.

  The factory and `.mjs` path rewrites read the project's Panda config first
  (the `panda.config.*` above the file, or above the `styled-system` folder of a
  relative path), as the run leaves it. `cerberus` → `styled` happens only when
  that config will set `jsxFactory: 'styled'`, and `.mjs` → `.js` only when it
  will write `.js`. A config with `outExtension: 'mjs'` keeps its paths. One
  that still sets `jsxFactory: 'cerberus'`, can't be read, writes another
  `outdir`, belongs to another package or can't be found gets a TODO instead of
  a rewrite. The factory rename also covers namespace imports (`jsx.cerberus`)
  and re-exports (`export { styled as cerberus } from`), and flags
  `export * from 'styled-system/jsx'`. It flags `MenuContent` with a direct
  `MenuPositioner` child, whose children `Menu.ContentGroup` would drop, and
  every other direct child that v2 reads as a part of its abstraction where v1
  rendered it as content or dropped it: a backdrop or positioner in `Dialog`,
  triggers and items in `Pagination`, the parts of `Avatar`, `Admonition`,
  `Popover`, `Select`, `Combobox`, `Slider` and `Marquee`, labels, helper and
  error texts in `Field`, an `OptionGroupLabel` that isn't the one first child
  of `OptionGroup`, a second label or indicator in `ComboItemGroup` and
  `ComboItemWithIndicator`, and children v1 ignored that the codemod can't drop
  (or, in a `FileUploader` with `showPreview={false}`, its parts). Children
  count through fragments, conditions, arrays and `.map()` callbacks, and a
  layout that still renders as v1 did (one `FieldLabel` with children, first)
  isn't flagged. Each case has its own rule id (`dialog-part-child`,
  `field-part-child`, `file-uploader-children`…). When the run moved paths to
  `.js`, the codegen next step says they resolve only after
  `panda codegen --clean`.

  `<MenuTrigger …>` becomes `<Menu.Trigger … asChild>`, with `asChild` last
  because v1 forced it on; only a use that isn't a JSX element
  (`as={MenuTrigger}`, a component map, an export) is flagged, at the use. When
  a v2 namespace's name is taken by the file's own code, such as a local
  `NumberInput` wrapper, the namespace is imported as `CerberusNumberInput`.
  v2/imports also rewrites the members of v1 objects that mean something else in
  v2, and only those: flat parts and `*Parts` members were already the bare
  part. The v1 `Tabs.List` becomes `Tabs.ListGroup`, `<Table.Root caption>`
  becomes `<Table caption>`, `Carousel.Root` with `showIndicators` or a spread
  becomes `Carousel.El`, `Clipboard.Trigger` becomes
  `Clipboard.TriggerWithTooltip` and `Clipboard.Indicator` becomes
  `Clipboard.CopyIndicator`. `showIndicators` is dropped from `CarouselRoot` and
  `CarouselParts.Root`, which ignored it. On a later run, a member counts as v1
  code only on evidence (a member only the v1 object had, a v1 import still in
  the file, or `package.json` on Cerberus 1); a member only v2 has, or a
  `package.json` on Cerberus 2, means v2, and with no evidence the use is
  flagged. Children that v2 reads as a part are flagged: a `Tabs.Indicator` in
  `Tabs.List`, a `Table.Caption` or `Table.Table` in `Table.Root`, and children
  of `Clipboard.Indicator` and `Clipboard.CopyText`, which v1 ignored.

  v1 props and children that v2 reads another way are rewritten when the v1
  render is certain, and flagged otherwise. A lone
  `<TooltipTrigger>Hover me</TooltipTrigger>` child of `Tooltip` becomes
  `<Tooltip.Trigger asChild><button>Hover me</button></Tooltip.Trigger>`: v1
  made the child its own `<button>` trigger, while v2 renders no trigger for
  text and makes an icon the trigger. A literal Tooltip `positioning` without
  `placement` gets `placement: 'bottom'`, which v1 left to Ark (v2 adds `top`).
  `<FieldLabel hideLabel>` becomes `<Field.Label srOnly>`.
  `<ItemList {...pagination}>` and `<CompactText {...pagination}>` lose the
  spread when it's the `PaginationParts.Context` state, which v2 reads from
  context instead of passing it to the DOM. A user `aria-hidden` that v1
  `FieldStatusIndicator` ignored is dropped, and so are the children (and a
  `children` prop) v1 ignored: those of `DialogCloseIconTrigger`,
  `FieldStatusIndicator` and `DatePickerCalendar`, and, in v1 code (a v1 import
  in the file, or Cerberus 1 in the project), of `CircularProgress`,
  `ProgressBar`, `Option` and a `FileUploader` that shows the preview, with an
  import only those children used. A lone `{item.label}` child of `Option`, of
  its own `item`, renders v1's label and stays. The rest is flagged with its own
  rule id: a Tooltip trigger child it can't rewrite (`tooltip-part-child`), a
  `positioning` that isn't a literal object (`tooltip-positioning-placement`), a
  non-literal `hideLabel` (`field-label-hide-label`), other props or part
  children on the Pagination lists (`pagination-list-props`), and children that
  v1 ignored and v2 renders, next to a spread that can pass children, in code
  that may be v2, or in `Clipboard.CopyText`. A JSX comment no longer counts as
  a child of `Clipboard.Indicator`. A flagged member (`FileUploadParts.Content`)
  is flagged once, at its opening tag, not again at its closing tag, and a
  rewrite that wraps or moves JSX children keeps the space after an element
  (`<b>here</b> now`).

  `data-color-mode` next to a `className` that isn't a plain string joins it
  through Panda's `cx`: `<nav data-color-mode="dark" className={vstack(…)}>`
  becomes `<nav className={cx('dark', vstack(…))}>`, for a literal or
  conditional mode (`cx` drops `undefined`, so an unset mode still inherits).
  `cx` comes from the file's own import of `styled-system/css`, or is added next
  to its other `styled-system` imports (or where the Panda config writes
  `styled-system`), as `pandaCx` when `cx` is already a name in the file. An
  element with a spread that can also set `className` is flagged instead.
  Setting, reading or deleting `dataset.colorMode` from JS writes
  `data-color-mode` without naming it, so it is flagged (`color-mode-dataset`),
  through destructuring, `Object.assign`, `in` and a variable holding the
  dataset too; so is `data-color-mode` in a template literal. A statement added
  to a file no longer doubles the `;` after a `'use client'` directive.

  Every flag has a stable kebab-case `rule` id (`menu-trigger-value`,
  `namespace-clash`, `tag-palette-dynamic`…), so a person or an agent can work
  through one kind of flag at a time: `git grep -n "\[tag-palette-dynamic\]"`,
  or group the report's `flags` by `rule`. The id ends the TODO comment, so a
  later run reads it back even where the first run rewrote the flagged code, and
  it never changes between versions. A TODO from a `2.1.0-next` codemod gets its
  id when a transform flags the same code again, and is reported as `unknown`
  otherwise. The codemod docs list every rule id. It finds the Cerberus packages
  an app has however it asks for them: the `package.json` spec (npm and JSR
  aliases included), then the pnpm, Yarn or Bun catalog a `catalog:` spec points
  at, then the version installed in `node_modules`. `designSystem` is the name
  the app installs the package under (`@cerberus/data-grid` from
  `catalog:cerberus`), and the install step names the app's package manager and
  every Cerberus and Panda package it has, or the catalog entries to set.
