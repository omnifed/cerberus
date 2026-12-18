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
 */

export interface RuleInfo {
  /** The transform that raises it. */
  transform: 'v2/imports' | 'v2/config' | 'v2/styling' | 'v2/props'
  /** What it flags, in a few words, with code in backticks (Markdown). */
  summary: string
}

export const RULES = {
  // v2/imports
  'avatar-context-removed': {
    transform: 'v2/imports',
    summary: '`useAvatarContext`, which v2 removed',
  },
  'file-upload-content-removed': {
    transform: 'v2/imports',
    summary:
      '`FileUploadContent`, `FileUploadParts.Content` and its props type',
  },
  'pagination-trigger-props-removed': {
    transform: 'v2/imports',
    summary: 'The Pagination `TriggerProps` type, now one type per trigger',
  },
  'parts-value-type-removed': {
    transform: 'v2/imports',
    summary: 'The `TablePartsValue` and `TabsPartsValue` types',
  },
  'factory-type-removed': {
    transform: 'v2/imports',
    summary:
      'The v1 factory types (`CerberusPrimitiveProps`, `CerberusProps`…)',
  },
  'namespace-clash': {
    transform: 'v2/imports',
    summary:
      'A v1 name that moves into a v2 namespace whose name (and alias) the file already uses',
  },
  'rename-clash': {
    transform: 'v2/imports',
    summary: 'A v1 name whose v2 name the file already uses',
  },
  'menu-trigger-value': {
    transform: 'v2/imports',
    summary:
      "`MenuTrigger` used as a value, where `asChild` can't be added for it",
  },
  'menu-content-positioner': {
    transform: 'v2/imports',
    summary: 'A `MenuPositioner` placed directly inside `MenuContent`',
  },
  'v1-object-unknown': {
    transform: 'v2/imports',
    summary:
      'A `Tabs`, `Table`, `Carousel` or `Clipboard` member that could be v1 or v2 code',
  },
  'tabs-list-indicator': {
    transform: 'v2/imports',
    summary: 'A v1 `Tabs.List` with its own `Tabs.Indicator` child',
  },
  'table-root-part-child': {
    transform: 'v2/imports',
    summary: 'A v1 `Table.Root` with a direct caption or table child',
  },
  'table-root-value': {
    transform: 'v2/imports',
    summary: 'A v1 `Table.Root` used as a value, not a JSX element',
  },
  'clipboard-indicator-children': {
    transform: 'v2/imports',
    summary: 'A v1 `Clipboard.Indicator` with children, which v1 ignored',
  },

  // v2/config
  'preset-options': {
    transform: 'v2/config',
    summary: '`createCerberusPreset` options, which v2 dropped',
  },

  // v2/styling
  'color-mode-selector': {
    transform: 'v2/styling',
    summary:
      'A CSS `[data-color-mode]` selector with no light, dark or system value',
  },
  'color-mode-html': {
    transform: 'v2/styling',
    summary: '`data-color-mode` in an HTML file',
  },
  'color-mode-class-name': {
    transform: 'v2/styling',
    summary:
      "A JSX `data-color-mode` next to a `className` that isn't a string",
  },
  'color-mode-string': {
    transform: 'v2/styling',
    summary: 'A string that names `data-color-mode` (tests, constants)',
  },
  'factory-unconfirmed': {
    transform: 'v2/styling',
    summary:
      '`cerberus` from `styled-system`, with no Panda config the codemod can read',
  },
  'factory-config-kept': {
    transform: 'v2/styling',
    summary:
      '`cerberus` from `styled-system`, whose Panda config sets another `jsxFactory`',
  },
  'factory-clash': {
    transform: 'v2/styling',
    summary:
      '`cerberus` from `styled-system`, where the file already uses `styled`',
  },
  'factory-reexport': {
    transform: 'v2/styling',
    summary:
      '`export *` from `styled-system/jsx`, whose factory is `styled` in v2',
  },
  'panda-spec-file': {
    transform: 'v2/styling',
    summary: 'An import of a Panda v1 spec file',
  },
  'mjs-path-unconfirmed': {
    transform: 'v2/styling',
    summary:
      'A `styled-system` `.mjs` path, with no Panda config the codemod can read',
  },
  'mjs-path-extension': {
    transform: 'v2/styling',
    summary:
      'A `styled-system` `.mjs` path, whose Panda config sets `outExtension`',
  },

  // v2/props
  'variant-root-missing': {
    transform: 'v2/props',
    summary:
      'A variant that moved to the root (`Dialog` `size`…), with no root in the same JSX',
  },
  'variant-root-conflict': {
    transform: 'v2/props',
    summary: 'A variant that moved to the root, where the root sets it too',
  },
  'admonition-icon': {
    transform: 'v2/props',
    summary: 'The deprecated `Admonition` `icon` prop',
  },
  'slider-thumbs-usage': {
    transform: 'v2/props',
    summary: '`usage` on `Slider.Thumbs`, which only the root takes',
  },
  'text-as-dynamic': {
    transform: 'v2/props',
    summary: "`<Text as>` with a value that isn't an element name literal",
  },
  'text-cerberus-clash': {
    transform: 'v2/props',
    summary: '`<Text as>`, where the file already uses the name `cerberus`',
  },
  'circular-progress-bg-style': {
    transform: 'v2/props',
    summary: 'The removed `CircularProgress` `bgStyle` prop',
  },
  'accordion-item-group-value': {
    transform: 'v2/props',
    summary: '`Accordion.ItemGroup` without the `value` v2 requires',
  },
  'tag-closable-shape': {
    transform: 'v2/props',
    summary: '`shape` on a closable `Tag`',
  },
  'tag-closable-palette': {
    transform: 'v2/props',
    summary: "A closable `Tag` palette v2 doesn't have",
  },
  'tag-filled-secondary-action': {
    transform: 'v2/props',
    summary: 'A filled `Tag` with the `secondaryAction` palette',
  },
  'tag-palette-dynamic': {
    transform: 'v2/props',
    summary: "A `Tag` palette that isn't a literal and could be one v2 lacks",
  },
  'tag-gradient-usage': {
    transform: 'v2/props',
    summary: 'A gradient `Tag` without `usage="outlined"`',
  },
  'file-status-variant': {
    transform: 'v2/props',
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
