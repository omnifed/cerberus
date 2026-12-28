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

  v2/styling also follows Panda v2's generated types. The token types (`Token`,
  `ColorToken`, `Tokens`, `ColorPalette` and every other `*Token`) move from
  `styled-system/tokens`, which now exports only `token`, to
  `styled-system/types`, where v2 exports them under the same names, through
  named imports and re-exports. `TagVariant['gradient']` (and `TagVariantProps`)
  from `styled-system/recipes` becomes `GradientTagVariant['gradient']`, the
  `gradientTag` recipe's identical values. The types Panda v2 removed are
  flagged with the closest v2 type, each with its own rule id: `CssProperties`
  (`css-properties-type-removed`: `PropertyValueMap` or `SystemProperties`),
  imports of `styled-system/types/csstype` (`csstype-import-removed`) and
  `styled-system/types/prop-type` (`prop-type-import-removed`), `TokenCategory`
  (`token-category-type-removed`), and the rest (`styled-system-type-removed`:
  the recipe and pattern config types, the other removed `styled-system/types`
  files, and a token type read through a namespace import).

  v2/imports drops props v1 accepted only because its types took any prop, and
  ignored: `lazyLoad` and the misspelled `unMountOnExit` on the Dialog root, a
  `DialogProvider` `size` the recipe doesn't have (`"30%"`; v1's root ran no
  recipe), `asChild` and `placement` on `Tooltip`, `resize={false}` on
  `Textarea`, and `className={datePicker()}` on the DatePicker content (with the
  recipe import, when nothing else uses it). v2 rejects each one, and none
  changed what v1 rendered.

### Patch Changes

- 3bdbbba: A canary codemod (`npx @cerberus-design/codemod@next`) now prints an
  install step that installs the canary. It pins every Cerberus package, in npm
  and JSR specs and in catalog entries, to the codemod's own version, since a
  prerelease never matches `^2`. Panda stays at `^2`. With pnpm, the step also
  lists the `minimumReleaseAgeExclude` entries (`'@cerberus-design/*'`,
  `'@jsr/cerberus__*'`) for `pnpm-workspace.yaml`, because pnpm holds back
  packages published in the last day.
- 5ca4315: The install step works as printed on every package manager. On pnpm
  it adds `allowBuilds` for `@parcel/watcher` (Panda v2 depends on it, and pnpm
  11+ fails the install until it's allowed), and a canary names JSR packages as
  `npm:@jsr/cerberus__…`, since pnpm 10 ignores `minimumReleaseAgeExclude` for
  `jsr:` specs. The entries to add now print before the command, and a run with
  no edits on a project already on v2 leaves out the install and path alias
  steps.
- 88d36fe: No `Tag` takes the `action` palette any more, as in v1 (#2929). In
  `2.0.0`, `<Tag palette="action">` compiled with or without `onClick`. Without
  it, it rendered a filled tag with no palette styles, since the `tag` recipe
  has no `action`. `action` is gone from the `closableTag` recipe,
  `ClosableTagProps` and `TagProps`, so it's now a type error: use
  `secondaryAction`.

  Closable tags follow the closable Tag design. They take `secondaryAction` (the
  default), the new neutral `page`, or `danger`, each `filled` or `outlined`.
  They are `2rem` tall with a `1px` border. The close button is a ghost
  `IconButton` that fills the tag's height inside its border: `action`, or
  `danger` on a `danger` tag. While `pending`, the tag is neutral and shows a
  skeleton bar (the global `aria-busy` skeleton) in place of its label, with no
  close button. Every text color passes WCAG AA in each theme, light and dark.
  The filled `danger` closable tag is now `danger.text.100` on
  `danger.surface.100`, because `2.0.0`'s `danger.text.inverse` on
  `danger.bg.initial` failed contrast.

  The codemod rewrites a closable `palette="page"` in v1 code to
  `palette="secondaryAction"`, since v1 rendered it that way. Where it can't
  tell v1 code from v2, it flags it (`tag-closable-palette`).
- acc0b7d: Better light and color in the codemod's interactive mode. The
  CERBERUS wordmark now rises in an amber glow, the eyes of the center head
  light its face when it snarls, and embers leave short trails. Gradients blend
  in OKLab, so a fade from amber to black keeps its color. Terminals with 256
  colors, such as macOS Terminal, get the color that looks nearest, so ambers
  and flames no longer turn pink. With 16 colors there is no glow. Plain output
  is unchanged.
- bf70e46: A small ferry with a glowing lantern now rides the progress bar while
  the guided migration type-checks and runs its final checks. It shows only
  where the window has rows to spare, so it never takes room from the rest of
  the screen.
- 8995355: Fix `finish` by hand crashing after the last type error is skipped or
  fixed. A screen now shows that the codemod is looking for parts that will
  crash.

  - **Skipping:** a resumed `finish` doesn't ask again about type errors and
    crashing parts you skipped, and undo brings them back.
  - **Undo:** it goes back to the stage where the step was made, also from the
    last screen.
  - **Checking again:** a save during a type check is checked too. When types
    can't be checked, the card stays and says why, instead of counting the
    errors as fixed.
  - **`check`:** it lists skipped TODOs and choices as open, and counts the same
    open items as the last screen of `finish`.
- ae8cc6e: Fixes and choices change only the element a TODO is about. When JSX
  was nested on one line, `finish` could change an element around it instead:
  drop a parent's `shape`, or suggest removing the code next to a `ProgressBar`.
  When two elements on a line share a TODO, it leaves both for you.
- 9976b20: The `--help` example and the README run the codemod from your app's
  root, without a path. It finds your Panda config and source files by itself.
- 64f2300: Finish the v2 migration with Claude Code (recommended) or by hand.
  After a run, pick one on the summary (or run
  `npx @cerberus-design/codemod@<version> finish`). Either way, the codemod
  notes the type errors v1 already had, upgrades the packages with the catalog
  entries and pnpm settings the install needs, runs `panda codegen`, adds the
  `styled-system/*` path, and fixes every TODO with one right answer.

  By hand, it then takes you through the rest one card at a time: your code, a
  suggested diff and your editor for each TODO, then the new type errors and the
  changed behavior. You can undo, skip, stop and come back. With Claude Code, it
  opens Claude with only what's left, and goes on when you exit it. Other agents
  get the prompt.

  Both paths show each choice about looks with a before and after, as a sketch
  in the terminal or with the real v1 and v2 styles in the browser, and apply
  your answer everywhere. Both end with the same checks: your formatter,
  codegen, types, and a codemod re-run.

  New commands: `finish`, `check` (what's left, as text), `choices`, and `skill`
  (also `--skill`) to only add the agent skill. The report has a new `agent`
  next step, and `done` on the steps `finish` did.

  A gradient `Tag` with `usage="filled"` is now a choice that keeps the filled
  gradient by default, since v2 fills gradient tags without the prop. A `usage`
  from a variable or a spread is no longer flagged.

  The install step now asks for at least the codemod's own version (`^2.1.0`)
  instead of `^2`, so an old lockfile can't keep a release without its fixes.
- 4ec752c: Catch three Panda v2 changes that break v1 code without an error.

  - **`d` style prop:** `d="flex"` becomes `display="flex"`, in style props and
    in `css()`, `cva()` and patterns. In Panda, `d` is the SVG path property,
    and it only worked as `display` in v1 when another file used the same value.
    An SVG `path` keeps its `d`, and unclear cases get a TODO (`d-style-prop`).
  - **`cssgen:done` hooks:** one that returns CSS gets a TODO
    (`cssgen-done-return`), because Panda v2 ignores what it returns.
  - **`styled-system` aliases:** Turbopack aliases that leave out a folder
    Cerberus v2 imports become one `'styled-system/*'` alias. In a webpack or
    Vite config they get a TODO (`styled-system-alias`). `finish` now points at
    a bundler alias that can't work, not only at a missing one.
- bf5e274: Find v2 parts outside their root, such as a `Field.HelperText` next
  to its `Field`. They type-check and build, then throw when they render, and
  the codemod used to call that `clean`. It now follows each part through the
  components and Next.js layouts that render it. One that will crash is work
  left in the run's summary, `check`, the report (`rootless`) and the last
  screen, and `finish` by hand has a card for it with a suggested wrap. One it
  can't follow is listed to look at, and doesn't block.

  The last screen, `check` and the next steps also say that your app's build
  wasn't checked, with the command to run.
- 22578bb: Keep the v1 render of recipe variants. v1 styled each slot with the
  variant of the element that rendered it, and v2 applies the root's to every
  part, so:

  - A variant v1 ignored is dropped: `size` on `DialogProvider`, `DialogRoot`
    and `DialogParts.Root` (any value), `effect` on `CollapsibleRoot`, `size` on
    `Field`, `FieldRoot` and `RadioGroupRoot`, `palette` on `RatingRoot`, any
    variant on a v1 `*RootProvider`, and a variant on a part whose slot it
    doesn't style. `<DialogProvider size="sm"><Dialog size="lg">` becomes
    `<Dialog.Root size="lg">` with no flag.
  - A part's variant moves to the root when every slot it styles had the same
    value in v1: `Dialog.Content` and `Select.Content` `size` (v2 read it as
    Panda's width and height), and `Field.Input`, `Fieldset.Legend` and
    `.HelperText`, `PinInput.Input`, `RadioGroup.ItemControl` and `.ItemText`
    and `Rating.Item`. Parts styled with different values are flagged
    `variant-root-conflict`, and a part with no root in the same JSX
    `variant-root-missing`.

  A string in braces that the codemod moves is written plainly: `size={'md'}`
  and ``size={`md`}`` become `size="md"`. A value that a JSX string would read
  differently (a backslash, a line break, an `&` or both quotes) keeps its
  braces.
- 13f5a72: Add `Steps`, which guides people through a task that has an order.
  `Steps.ItemGroup` renders a numbered step that turns into a check when it's
  done. It supports a vertical orientation, a `linear` mode, a progress bar and
  the action palettes, and a horizontal list shows only the current step's title
  in a narrow space.

  The codemod's check for parts outside their root knows the `Steps` parts.
