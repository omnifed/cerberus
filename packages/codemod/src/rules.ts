/**
 * The rule id of every kind of flag, so a person or an agent can work
 * through the TODO comments one kind at a time instead of reading each
 * message.
 *
 * An id is a contract: it is written into the TODO comment
 * (`… <guide link> [menu-trigger-value]`) and the JSON report, and a later
 * run reads it back from the comment. Never rename or reuse one. A new kind
 * of flag gets a new id, named for the case it flags (not for its message),
 * in kebab-case. `tests/codemod/todo/rules.test.ts` checks the ids, that every
 * one is used, and that a fixture shows each.
 *
 * A rule that's no longer needed is removed, and its id is retired: never
 * give it to another case. A TODO left by an earlier run keeps its id, and a
 * later run still reports it under that id. Retired ids:
 * - `tag-filled-secondary-action`: filled tags have `secondaryAction` again
 *   (#2921).
 */

export interface RuleInfo {
  /** The transform that raises it. */
  transform: 'v2/imports' | 'v2/config' | 'v2/styling' | 'v2/props'
  /**
   * What the migration skill (`skills/cerberus-v2-migration`) does with it by
   * default: `fix` it, fix it and list a visual `check`, or `ask` the
   * person, because every fix would change what v1 rendered or needs a design
   * choice. The summary lists the `ask` ones under "Only you". The skill's
   * `references/rules.md` labels each rule the same way (a test checks).
   */
  agent: RuleAgent
  /** What it flags, in a few words, with code in backticks (Markdown). */
  summary: string
}

export type RuleAgent = 'fix' | 'check' | 'ask'

export const RULES = {
  // v2/imports
  'avatar-context-removed': {
    transform: 'v2/imports',
    agent: 'fix',
    summary: '`useAvatarContext`, which v2 removed',
  },
  'file-upload-content-removed': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      '`FileUploadContent`, `FileUploadParts.Content` and its props type',
  },
  'pagination-trigger-props-removed': {
    transform: 'v2/imports',
    agent: 'fix',
    summary: 'The Pagination `TriggerProps` type, now one type per trigger',
  },
  'parts-value-type-removed': {
    transform: 'v2/imports',
    agent: 'fix',
    summary: 'The `TablePartsValue` and `TabsPartsValue` types',
  },
  'factory-type-removed': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      'The v1 factory types (`CerberusPrimitiveProps`, `CerberusProps`…)',
  },
  'namespace-clash': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      'A v1 name that moves into a v2 namespace whose name (and alias) the file already uses',
  },
  'rename-clash': {
    transform: 'v2/imports',
    agent: 'fix',
    summary: 'A v1 name whose v2 name the file already uses',
  },
  'menu-trigger-value': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      "`MenuTrigger` used as a value, where `asChild` can't be added for it",
  },
  'menu-content-positioner': {
    transform: 'v2/imports',
    agent: 'fix',
    summary: 'A `MenuPositioner` placed directly inside `MenuContent`',
  },
  'dialog-part-child': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      'A `DialogBackdrop` or `DialogPositioner` directly inside `Dialog`',
  },
  'date-picker-calendar-children': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      'Children of `DatePickerCalendar`, which v1 ignored, next to a spread',
  },
  'pagination-part-child': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      'A Pagination trigger, `Item` or `Ellipsis` part directly inside `Pagination`',
  },
  'avatar-part-child': {
    transform: 'v2/imports',
    agent: 'check',
    summary: 'An `AvatarFallback` or `AvatarImage` directly inside `Avatar`',
  },
  'admonition-part-child': {
    transform: 'v2/imports',
    agent: 'ask',
    summary:
      'An Admonition part (`AdmonitionHeading`…) directly inside `Admonition`',
  },
  'popover-part-child': {
    transform: 'v2/imports',
    agent: 'check',
    summary:
      'A Popover trigger, positioner, content or arrow directly inside `Popover`',
  },
  'select-part-child': {
    transform: 'v2/imports',
    agent: 'check',
    summary:
      'A Select part other than an option (`SelectLabel`…) directly inside `Select`',
  },
  'combobox-part-child': {
    transform: 'v2/imports',
    agent: 'check',
    summary:
      'A Combobox part other than an item (`ComboboxLabel`…) directly inside `Combobox`',
  },
  'combobox-item-group-label-child': {
    transform: 'v2/imports',
    agent: 'fix',
    summary: 'A `ComboboxItemGroupLabel` directly inside `ComboItemGroup`',
  },
  'combobox-item-indicator-child': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      'A `ComboboxItemIndicator` directly inside `ComboItemWithIndicator`',
  },
  'select-option-children': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      "Children of a Select `Option` other than its `item.label`, which v1 ignored, that the codemod can't drop",
  },
  'option-group-label-child': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      "An `OptionGroupLabel` that isn't the one first child of `OptionGroup`",
  },
  'slider-part-child': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      'A Slider part other than the label or value text directly inside `Slider`',
  },
  'marquee-part-child': {
    transform: 'v2/imports',
    agent: 'ask',
    summary:
      'A Marquee `Edge`, `Viewport` or `Content` directly inside `Marquee`',
  },
  'file-uploader-part-child': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      'A FileUpload part directly inside `FileUploader` with `showPreview={false}`',
  },
  'file-uploader-children': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      "Children of a `FileUploader` that may show the preview, which v1 dropped, that the codemod can't drop",
  },
  'field-part-child': {
    transform: 'v2/imports',
    agent: 'check',
    summary:
      'A `FieldLabel`, `FieldRequiredIndicator`, `FieldHelperText` or `FieldErrorText` directly inside `Field`',
  },
  'tooltip-part-child': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      "A `TooltipTrigger` (or other Tooltip part) directly inside `Tooltip`, where the codemod can't add the button",
  },
  'circular-progress-children': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      "Children of `CircularProgress`, which v1 ignored, that the codemod can't drop",
  },
  'progress-bar-children': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      "Children of `ProgressBar`, which v1 ignored, that the codemod can't drop",
  },
  'dialog-close-icon-trigger-children': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      'Children of `DialogCloseIconTrigger`, which v1 ignored, next to a spread',
  },
  'field-status-indicator-children': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      'Children of `FieldStatusIndicator`, which v1 ignored, next to a spread',
  },
  'field-label-hide-label': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      "`FieldLabel` `hideLabel` that isn't a literal, or next to a spread or `srOnly`",
  },
  'pagination-list-props': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      '`ItemList` or `CompactText` with props or children v1 ignored, now passed to the DOM',
  },
  'v1-object-unknown': {
    transform: 'v2/imports',
    agent: 'fix',
    summary:
      'A `Tabs`, `Table`, `Carousel` or `Clipboard` member that could be v1 or v2 code',
  },
  'tabs-list-indicator': {
    transform: 'v2/imports',
    agent: 'fix',
    summary: 'A v1 `Tabs.List` with its own `Tabs.Indicator` child',
  },
  'table-root-part-child': {
    transform: 'v2/imports',
    agent: 'fix',
    summary: 'A v1 `Table.Root` with a direct caption or table child',
  },
  'table-root-value': {
    transform: 'v2/imports',
    agent: 'fix',
    summary: 'A v1 `Table.Root` used as a value, not a JSX element',
  },
  'clipboard-indicator-children': {
    transform: 'v2/imports',
    agent: 'fix',
    summary: 'A v1 `Clipboard.Indicator` with children, which v1 ignored',
  },
  'clipboard-copy-text-children': {
    transform: 'v2/imports',
    agent: 'fix',
    summary: 'A v1 `Clipboard.CopyText` with children, which v1 ignored',
  },

  // v2/config
  'preset-options': {
    transform: 'v2/config',
    agent: 'fix',
    summary: '`createCerberusPreset` options, which v2 dropped',
  },

  // v2/styling
  'cssgen-done-return': {
    transform: 'v2/config',
    agent: 'fix',
    summary:
      'A `cssgen:done` hook that returns CSS, which Panda v2 calls and then ignores',
  },
  'color-mode-selector': {
    transform: 'v2/styling',
    agent: 'fix',
    summary:
      'A CSS `[data-color-mode]` selector with no light, dark or system value',
  },
  'color-mode-html': {
    transform: 'v2/styling',
    agent: 'fix',
    summary: '`data-color-mode` in an HTML file',
  },
  'color-mode-class-name': {
    transform: 'v2/styling',
    agent: 'fix',
    summary:
      "A JSX `data-color-mode` the codemod can't add to `className`: a spread can set `className` too, the mode has no value, or no `styled-system/css` is found for `cx`",
  },
  'color-mode-dataset': {
    transform: 'v2/styling',
    agent: 'fix',
    summary:
      '`dataset.colorMode` (the `data-color-mode` attribute) set, read or deleted from JS',
  },
  'color-mode-string': {
    transform: 'v2/styling',
    agent: 'fix',
    summary: 'A string that names `data-color-mode` (tests, constants)',
  },
  'factory-unconfirmed': {
    transform: 'v2/styling',
    agent: 'fix',
    summary:
      '`cerberus` from `styled-system`, with no Panda config the codemod can read',
  },
  'factory-config-kept': {
    transform: 'v2/styling',
    agent: 'ask',
    summary:
      '`cerberus` from `styled-system`, whose Panda config sets another `jsxFactory`',
  },
  'factory-clash': {
    transform: 'v2/styling',
    agent: 'fix',
    summary:
      '`cerberus` from `styled-system`, where the file already uses `styled`',
  },
  'factory-reexport': {
    transform: 'v2/styling',
    agent: 'fix',
    summary:
      '`export *` from `styled-system/jsx`, whose factory is `styled` in v2',
  },
  'panda-spec-file': {
    transform: 'v2/styling',
    agent: 'fix',
    summary: 'An import of a Panda v1 spec file',
  },
  'mjs-path-unconfirmed': {
    transform: 'v2/styling',
    agent: 'fix',
    summary:
      'A `styled-system` `.mjs` path, with no Panda config the codemod can read',
  },
  'mjs-path-extension': {
    transform: 'v2/styling',
    agent: 'fix',
    summary:
      'A `styled-system` `.mjs` path, whose Panda config sets `outExtension`',
  },
  'styled-system-alias': {
    transform: 'v2/styling',
    agent: 'fix',
    summary:
      'Bundler aliases for single `styled-system` folders, without all the ones Cerberus v2 imports',
  },
  'd-style-prop': {
    transform: 'v2/styling',
    agent: 'check',
    summary:
      "`d` that may be meant as `display`: next to a `display`, with a value the codemod can't read, or on a component it doesn't know",
  },
  'css-properties-type-removed': {
    transform: 'v2/styling',
    agent: 'fix',
    summary: 'The `CssProperties` type from `styled-system/types`',
  },
  'csstype-import-removed': {
    transform: 'v2/styling',
    agent: 'fix',
    summary: 'An import of `styled-system/types/csstype` (`Property`…)',
  },
  'prop-type-import-removed': {
    transform: 'v2/styling',
    agent: 'fix',
    summary: 'An import of `styled-system/types/prop-type` (`UtilityValues`…)',
  },
  'token-category-type-removed': {
    transform: 'v2/styling',
    agent: 'fix',
    summary: 'The `TokenCategory` type from `styled-system/tokens`',
  },
  'styled-system-type-removed': {
    transform: 'v2/styling',
    agent: 'fix',
    summary:
      'Another `styled-system/types` export or file Panda v2 removed (`RecipeConfig`, `types/conditions`…), or a token type through a namespace import',
  },

  // v2/props
  'variant-root-missing': {
    transform: 'v2/props',
    agent: 'fix',
    summary:
      'A variant that moved to the root (`Dialog` `size`, `Select.Content` `size`…), with no root in the same JSX',
  },
  'variant-root-conflict': {
    transform: 'v2/props',
    agent: 'ask',
    summary:
      'A variant that moved to the root, where the root sets it too or the parts set different ones',
  },
  'admonition-icon': {
    transform: 'v2/props',
    agent: 'fix',
    summary:
      "A deprecated `Admonition` `icon` the codemod can't move into an `Admonition.Indicator` child",
  },
  'slider-thumbs-usage': {
    transform: 'v2/props',
    agent: 'fix',
    summary: '`usage` on `Slider.Thumbs`, which only the root takes',
  },
  'text-as-dynamic': {
    transform: 'v2/props',
    agent: 'fix',
    summary: "`<Text as>` with a value that isn't an element name literal",
  },
  'text-cerberus-clash': {
    transform: 'v2/props',
    agent: 'fix',
    summary: '`<Text as>`, where the file already uses the name `cerberus`',
  },
  'circular-progress-bg-style': {
    transform: 'v2/props',
    agent: 'fix',
    summary: 'The removed `CircularProgress` `bgStyle` prop',
  },
  'accordion-item-group-value': {
    transform: 'v2/props',
    agent: 'fix',
    summary: '`Accordion.ItemGroup` without the `value` v2 requires',
  },
  'tag-closable-shape': {
    transform: 'v2/props',
    agent: 'check',
    summary: '`shape` on a closable `Tag`',
  },
  'tag-closable-palette': {
    transform: 'v2/props',
    agent: 'fix',
    summary:
      "A closable `Tag` palette v2 doesn't have, or a `page` one v1 rendered as `secondaryAction`",
  },
  'tag-palette-dynamic': {
    transform: 'v2/props',
    agent: 'fix',
    summary:
      "A closable `Tag` palette that isn't a literal and could be one v2 lacks, or `page`",
  },
  'tag-gradient-usage': {
    transform: 'v2/props',
    agent: 'ask',
    summary:
      'A gradient `Tag` with `usage="filled"`: v2 fills it without the prop',
  },
  'tooltip-positioning-placement': {
    transform: 'v2/props',
    agent: 'fix',
    summary:
      "A `Tooltip` `positioning` that isn't a literal object, and may lack the `placement` v1 left to Ark",
  },
  'file-status-variant': {
    transform: 'v2/props',
    agent: 'fix',
    summary: 'The `status` option of the `fileStatus` recipe',
  },
} as const satisfies Record<string, RuleInfo>

export type RuleId = keyof typeof RULES

/**
 * The rule of a TODO comment written before comments carried one (by a
 * `2.1.0-next` codemod), when no transform raises its flag again.
 */
export const UNKNOWN_RULE = 'unknown'

/** The shape every rule id has: kebab-case. */
export const RULE_ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/
