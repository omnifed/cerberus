/**
 * The v1 → v2 rename table for `@cerberus-design/react`, written by hand from
 * the migration guide (§5 Component namespaces).
 *
 * `tests/codemod/imports/rename-table.test.ts` compares it with the `v1.9.0`
 * exports and the current v2 exports: every v1 export that v2 dropped must be
 * mapped here or listed as removed, and every target must exist in v2.
 */
import { guide } from '../../guide'
import type { RuleId } from '../../rules'

/** Where a v1 export went. */
export type Target =
  /**
   * A part of a v2 namespace: `Thead` → `Table.Header`. With `asChild`, the
   * v1 export rendered the part with `asChild` forced on, so each JSX use
   * gets `asChild` last and any other use is flagged.
   */
  | { kind: 'member'; namespace: string; member: string; asChild?: boolean }
  /** A plain rename, mostly prop types: `DialogHeadingProps` → `DialogTitleProps`. */
  | { kind: 'rename'; name: string }
  /** A v1 `*Parts` object, now the v2 namespace: `DialogParts` → `Dialog`. */
  | { kind: 'parts'; namespace: string }
  /** Gone, or kept but needs a person: left in place and flagged. */
  | { kind: 'flag'; rule: RuleId; message: string; url: string }

/** A flag for a v1 export or member: what it is, what to do, where to read. */
export interface FlagTarget {
  rule: RuleId
  message: string
  url: string
}

/**
 * v1 flat parts that follow the pattern: `<Namespace><Part>` →
 * `<Namespace>.<Part>`. Only the names listed here are rewritten.
 */
const PARTS: Record<string, string[]> = {
  Accordion: [
    'Item',
    'ItemContent',
    'ItemGroup',
    'ItemIndicator',
    'ItemTrigger',
    'Root',
    'RootProvider',
  ],
  Admonition: ['Content', 'Description', 'Heading', 'Indicator', 'Root'],
  Avatar: ['Fallback', 'Image', 'Root', 'RootProvider'],
  Button: ['Group', 'Icon'],
  Carousel: [
    'Control',
    'Indicator',
    'IndicatorGroup',
    'Item',
    'ItemGroup',
    'NextTrigger',
    'PrevTrigger',
    'Root',
    'RootProvider',
  ],
  Checkbox: [
    'Control',
    'Group',
    'HiddenInput',
    'Indicator',
    'Label',
    'Root',
    'RootProvider',
  ],
  CircularProgress: [
    'Circle',
    'CircleRange',
    'CircleTrack',
    'InfoGroup',
    'Label',
    'Root',
    'ValueText',
  ],
  Clipboard: [
    'Context',
    'Control',
    'Indicator',
    'Input',
    'Label',
    'Root',
    'RootProvider',
    'Trigger',
  ],
  Collapsible: ['Content', 'Indicator', 'Root', 'RootProvider', 'Trigger'],
  Combobox: [
    'ClearTrigger',
    'Content',
    'Context',
    'Control',
    'Input',
    'Item',
    'ItemGroup',
    'ItemGroupLabel',
    'ItemIndicator',
    'ItemText',
    'Label',
    'Positioner',
    'Root',
    'RootProvider',
    'StartIcon',
    'Trigger',
  ],
  DatePicker: [
    'Calendar',
    'ClearTrigger',
    'Content',
    'Context',
    'Control',
    'Label',
    'MonthSelect',
    'NextTrigger',
    'Positioner',
    'PrevTrigger',
    'RangeText',
    'Root',
    'RootProvider',
    'Table',
    'TableBody',
    'TableCell',
    'TableCellTrigger',
    'TableHead',
    'TableHeader',
    'TableRow',
    'Trigger',
    'View',
    'ViewControl',
    'ViewTrigger',
    'YearSelect',
  ],
  Dialog: [
    'Backdrop',
    'CloseIconTrigger',
    'CloseTrigger',
    'Content',
    'Context',
    'Description',
    'Positioner',
    'Root',
    'RootProvider',
    'Trigger',
  ],
  Field: [
    'ErrorText',
    'HelperText',
    'Input',
    'InputRoot',
    'Label',
    'RequiredIndicator',
    'Root',
    'RootProvider',
    'StartIndicator',
    'Textarea',
  ],
  Fieldset: ['ErrorText', 'HelperText', 'Legend', 'Root', 'RootProvider'],
  FileUpload: [
    'ClearTrigger',
    'Context',
    'Description',
    'Dropzone',
    'Heading',
    'HiddenInput',
    'Icon',
    'Item',
    'ItemDeleteTrigger',
    'ItemGroup',
    'ItemName',
    'ItemPreview',
    'ItemPreviewImage',
    'ItemSizeText',
    'Label',
    'Root',
    'RootProvider',
    'Trigger',
  ],
  Marquee: ['Content', 'Edge', 'Item', 'Root', 'RootProvider', 'Viewport'],
  Menu: [
    'Indicator',
    'Item',
    'ItemGroup',
    'Positioner',
    'Root',
    'RootProvider',
    'Separator',
    'TriggerItem',
  ],
  NumberInput: [
    'Control',
    'DecrementTrigger',
    'IncrementTrigger',
    'Input',
    'Label',
    'Root',
    'RootProvider',
    'Scrubber',
  ],
  Pagination: [
    'Context',
    'Ellipsis',
    'Item',
    'NextTrigger',
    'PrevTrigger',
    'Root',
    'RootProvider',
  ],
  PinInput: [
    'Control',
    'HiddenInput',
    'Input',
    'Label',
    'Root',
    'RootProvider',
  ],
  Popover: [
    'Anchor',
    'Arrow',
    'ArrowTip',
    'Body',
    'CloseTrigger',
    'Content',
    'Description',
    'Footer',
    'Header',
    'Positioner',
    'Root',
    'RootProvider',
    'Title',
    'Trigger',
  ],
  ProgressBar: ['Bar', 'Root'],
  RadioGroup: [
    'Indicator',
    'Item',
    'ItemControl',
    'ItemHiddenInput',
    'ItemText',
    'Label',
    'Root',
    'RootProvider',
  ],
  Rating: [
    'Context',
    'Control',
    'HiddenInput',
    'Item',
    'ItemContext',
    'Label',
    'Root',
  ],
  Select: [
    'ClearTrigger',
    'Content',
    'Control',
    'HiddenSelect',
    'Indicator',
    'Item',
    'ItemGroup',
    'ItemGroupLabel',
    'ItemIndicator',
    'ItemText',
    'Label',
    'Positioner',
    'Root',
    'RootProvider',
    'Trigger',
    'ValueText',
  ],
  Slider: [
    'Control',
    'DraggingIndicator',
    'HiddenInput',
    'Label',
    'Marker',
    'MarkerGroup',
    'MarkerIndicator',
    'Range',
    'Root',
    'RootProvider',
    'Thumb',
    'Track',
    'ValueText',
  ],
  Switch: ['Control', 'HiddenInput', 'Label', 'Root', 'RootProvider', 'Thumb'],
  Table: ['Root', 'Trigger'],
  Tabs: ['Content', 'Indicator', 'List', 'Root', 'RootProvider', 'Trigger'],
  Tag: ['Root'],
  Toggle: ['Indicator', 'Root'],
  Tooltip: [
    'Arrow',
    'ArrowTip',
    'Content',
    'Positioner',
    'Root',
    'RootProvider',
    'Trigger',
  ],
}

/** v1 names that don't follow the pattern. `A.B` is a namespace part. */
const RENAMES: Record<string, string> = {
  // Values
  ComboItemGroup: 'Combobox.ItemGroupWithLabel',
  ComboItemText: 'Combobox.ItemText',
  ComboItemWithIndicator: 'Combobox.ItemWithIndicator',
  CompactText: 'Pagination.CompactList',
  DatePickerInput: 'DatePicker.InputGroup',
  DatePickerInputEl: 'DatePicker.Input',
  DialogHeading: 'Dialog.Title',
  DialogProvider: 'Dialog.Root',
  FieldStatusIndicator: 'Field.StatusIndicatorWithIcon',
  ItemList: 'Pagination.ItemList',
  MenuContent: 'Menu.ContentGroup',
  MenuContentEl: 'Menu.Content',
  MenuGroupLabel: 'Menu.ItemGroupLabel',
  MenuItemEl: 'Menu.Item',
  MenuItemGroupEl: 'Menu.ItemGroup',
  MenuItemGroupLabelEl: 'Menu.ItemGroupLabel',
  MenuSeparatorEl: 'Menu.Separator',
  MenuTriggerEl: 'Menu.Trigger',
  NextTrigger: 'Pagination.NextTriggerWithIcon',
  NotificationHeading: 'Notification.Title',
  PrevTrigger: 'Pagination.PrevTriggerWithIcon',
  RangePickerInput: 'DatePicker.RangeInputGroup',
  RatingGroupRootProvider: 'Rating.RootProvider',
  SliderProvider: 'Slider.RootProvider',
  Caption: 'Table.Caption',
  TableEl: 'Table.Table',
  Tbody: 'Table.Body',
  Td: 'Table.Cell',
  Tfoot: 'Table.Footer',
  Th: 'Table.HeaderCol',
  Thead: 'Table.Header',
  Tr: 'Table.Row',

  // Types
  CaptionProps: 'TableCaptionProps',
  CollapsibleProviderProps: 'CollapsibleRootProviderProps',
  ComboItemGroupProps: 'ComboboxItemGroupWithLabelProps',
  DatePickerInputElProps: 'DatePickerInputProps',
  DialogHeadingProps: 'DialogTitleProps',
  FieldIndicatorProps: 'FieldStartIndicatorProps',
  // Same name in v2, but for the plain span: v1's had the icon
  FieldStatusIndicatorProps: 'FieldStatusIndicatorWithIconProps',
  NotificationHeadingProps: 'NotificationTitleProps',
  PopoverBaseProps: 'PopoverProps',
  RangePickerInputProps: 'DatePickerRangeInputGroupProps',
  RatingGroupContextProps: 'RatingContextProps',
  RatingGroupControlProps: 'RatingControlProps',
  RatingGroupHiddenInputProps: 'RatingHiddenInputProps',
  RatingGroupItemContextProps: 'RatingItemContextProps',
  RatingGroupItemProps: 'RatingItemProps',
  SliderProviderProps: 'SliderRootProviderProps',
  TabContentProps: 'TabsContentProps',
  TabIndicatorProps: 'TabsIndicatorProps',
  TableElProps: 'TableTableProps',
  TableRootElProps: 'TableProps',
  TbodyProps: 'TableBodyProps',
  TdProps: 'TableCellProps',
  TfootProps: 'TableFooterProps',
  ThProps: 'TableHeaderColProps',
  TheadProps: 'TableHeaderProps',
  TrProps: 'TableRowProps',
}

/** v1 `*Parts` objects and the v2 namespace that replaced each. */
const PARTS_OBJECTS: Record<string, string> = {
  AccordionParts: 'Accordion',
  AdmonitionParts: 'Admonition',
  AvatarParts: 'Avatar',
  ButtonParts: 'Button',
  CarouselParts: 'Carousel',
  CheckboxParts: 'Checkbox',
  ComboboxParts: 'Combobox',
  DatePickerParts: 'DatePicker',
  DialogParts: 'Dialog',
  FieldParts: 'Field',
  FieldsetParts: 'Fieldset',
  FileUploadParts: 'FileUpload',
  NotificationParts: 'Notification',
  NumberInputParts: 'NumberInput',
  PaginationParts: 'Pagination',
  PinInputParts: 'PinInput',
  PopoverParts: 'Popover',
  RadioParts: 'RadioGroup',
  RatingParts: 'Rating',
  SelectParts: 'Select',
  SwitchParts: 'Switch',
  TableParts: 'Table',
  TabsParts: 'Tabs',
  ToggleParts: 'Toggle',
  TooltipParts: 'Tooltip',
}

function removed(
  rule: RuleId,
  message: string,
  anchor = '5-component-namespaces',
): FlagTarget {
  return { rule, message, url: guide(anchor) }
}

/**
 * Parts that changed name inside a namespace. Keys are v1 namespaces (and
 * `*Parts` objects). `''` is the namespace itself: `ButtonParts.Root` →
 * `Button`. A flag leaves the member in place.
 */
export const MEMBER_RENAMES: Record<
  string,
  Record<string, string | FlagTarget>
> = {
  ButtonParts: { Root: '' },
  DialogParts: { Heading: 'Title' },
  FieldParts: { StatusIndicator: 'StatusIndicatorWithIcon' },
  FileUploadParts: {
    Content: removed(
      'file-upload-content-removed',
      'FileUploadParts.Content was removed. Use a div with className={fileUploader().label}.',
    ),
  },
  NotificationParts: { Heading: 'Title' },
  Slider: { Provider: 'RootProvider' },
}

/** Parts renamed inside a namespace that `v2/props` rewrites (guide §6). */
export const PROP_MEMBER_RENAMES: Record<string, Record<string, string>> = {
  Tabs: { Tab: 'Trigger', Panel: 'Content' },
}

const FACTORY_TYPE =
  'The factory types are no longer exported. Use the cerberus() factory and infer props with ComponentProps.'

/** v1 exports that are gone or need a person. Left in place and flagged. */
const FLAGS: Record<string, FlagTarget> = {
  useAvatarContext: removed(
    'avatar-context-removed',
    'useAvatarContext was removed. Use useAvatar() with Avatar.RootProvider.',
  ),
  FileUploadContent: removed(
    'file-upload-content-removed',
    'FileUploadContent was removed. Use a div with className={fileUploader().label}.',
  ),
  FileUploadContentProps: removed(
    'file-upload-content-removed',
    'FileUploadContentProps was removed with FileUploadContent.',
  ),
  TriggerProps: removed(
    'pagination-trigger-props-removed',
    'TriggerProps is now PaginationPrevTriggerWithIconProps or PaginationNextTriggerWithIconProps.',
    'types',
  ),
  TablePartsValue: removed(
    'parts-value-type-removed',
    'TablePartsValue was removed with TableParts. Use typeof Table.',
    'types',
  ),
  TabsPartsValue: removed(
    'parts-value-type-removed',
    'TabsPartsValue was removed with TabsParts. Use typeof Tabs.',
    'types',
  ),
  ...Object.fromEntries(
    [
      'ArkFactoryProps',
      'ArkPropsWithRef',
      'BaseCerberusProps',
      'CerberusFactory',
      'CerberusFactoryFn',
      'CerberusFactoryObject',
      'CerberusPrimitiveEl',
      'CerberusPrimitiveProps',
      'CerberusPrimitiveRecipe',
      'CerberusProps',
      'CerberusRecipe',
      'CerberusSlotRecipe',
      'WithRecipeOptions',
    ].map((name) => [
      name,
      removed('factory-type-removed', `${name}: ${FACTORY_TYPE}`, 'types'),
    ]),
  ),
}

function buildTable(): Map<string, Target> {
  const table = new Map<string, Target>()
  for (const [namespace, members] of Object.entries(PARTS)) {
    for (const member of members) {
      table.set(namespace + member, { kind: 'member', namespace, member })
    }
  }
  for (const [from, to] of Object.entries(RENAMES)) {
    const [namespace, member] = to.split('.')
    table.set(
      from,
      member
        ? { kind: 'member', namespace, member }
        : { kind: 'rename', name: to },
    )
  }
  for (const [from, namespace] of Object.entries(PARTS_OBJECTS)) {
    table.set(from, { kind: 'parts', namespace })
  }
  // v1 `MenuTrigger` was `<MenuTriggerEl {...props} asChild />`
  table.set('MenuTrigger', {
    kind: 'member',
    namespace: 'Menu',
    member: 'Trigger',
    asChild: true,
  })
  for (const [from, flag] of Object.entries(FLAGS)) {
    table.set(from, { kind: 'flag', ...flag })
  }
  return table
}

/** Every v1 export of `@cerberus-design/react` that v2 renamed or removed. */
export const RENAME_TABLE: ReadonlyMap<string, Target> = buildTable()

/**
 * Deep import folders that moved: `@cerberus-design/react/button` →
 * `@cerberus-design/react/buttons`.
 */
export const DEEP_PATH_RENAMES: Record<string, string> = {
  button: 'buttons',
  'icon-button': 'buttons',
  'split-button': 'buttons',
}

/**
 * Names that left a deep import folder for another one. v1 `/file-upload`
 * also exported the file status component, which v2 keeps in `/file-status`.
 */
export const DEEP_PATH_MOVES: Record<string, Record<string, string>> = {
  'file-upload': Object.fromEntries(
    [
      'FileBaseStatusProps',
      'FileStatus',
      'FileStatusActions',
      'FileStatusKey',
      'FileStatusProps',
      'processStatus',
    ].map((name) => [name, 'file-status']),
  ),
}
