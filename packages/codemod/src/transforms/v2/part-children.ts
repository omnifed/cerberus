/**
 * Direct children that v2 reads as a part of their abstraction.
 *
 * A v1 abstraction rendered its children as content (or dropped them). Its
 * v2 counterpart runs them through `extractParts`: a direct child whose
 * component is in its `PARTS` map patches that built-in part instead of
 * rendering where it was, and a positioner drops its own children. The
 * names stay valid, so nothing fails to compile: the screen just changes.
 *
 * Each row is one v1 abstraction, named as v1 imported it, with the v1 names
 * of the children its v2 `PARTS` map claims, checked against
 * `git show v1.9.0:packages/react/src/components/<folder>/…` and the v2
 * component in `packages/react/src/components/<folder>/`. The comment above
 * a row says why the render differs. A use is flagged only when it does:
 * `same` lists the layouts that still render as v1 did.
 */
import type { ASTPath, Collection, JSCodeshift } from 'jscodeshift'
import { guide } from '../../guide'
import type { RuleId } from '../../rules'
import type { TransformContext } from '../../types'
import { lineOf, namesIn, pruneUnusedImports } from '../js'
import {
  cerberusMajor,
  directChildren,
  importsV1Names,
  v1JsxNames,
} from './v1-objects'
import { RENAME_TABLE } from './rename-table'

/** A direct child as `extractParts` sees it, with its v1 name. */
export interface Child {
  node: any
  /** Its v1 name, if it's a Cerberus element. */
  name?: string
  /** Whether the row's v2 `PARTS` map claims it. */
  part: boolean
}

interface PartChildRow {
  /** The v1 abstraction, as v1 imported it. */
  parents: string[]
  /** v1 names of the direct children that v2 reads as a part. */
  parts: string[]
  rule: RuleId
  message: string
  /** The guide section that explains it. */
  anchor: string
  /**
   * v1 dropped every child, so any child changes the render, except a part
   * listed here (by its v1 or v2 name) with no props and no children: a
   * patch that changes nothing.
   */
  ignoredChildren?: string[]
  /** Only when the abstraction's props say so. */
  when?: (element: any) => boolean
  /** The layouts with part children that still render as v1 did. */
  same?: (children: Child[], element: any) => boolean
  /**
   * v1 ignored every child, so dropping them renders as v1 did: they're
   * dropped instead of flagged. `'v1'`: v2 has a component of the same
   * name, so only in v1 code (a v1 import in the file, or Cerberus 1 in
   * package.json). A spread can pass children that would show once these
   * are gone, so an element with one is still flagged.
   */
  drop?: 'always' | 'v1'
  /** Only when the abstraction's props make the drop certain. */
  dropWhen?: (element: any) => boolean
}

/**
 * v1 names of parts: flat (`DialogPositioner`), and `*Parts` members
 * (`DialogParts.Positioner`) when v1 had that object.
 */
function v1Parts(component: string, members: string[], partsObject = true) {
  return members.flatMap((member) => [
    `${component}${member}`,
    ...(partsObject ? [`${component}Parts.${member}`] : []),
  ])
}

/**
 * A v1 part name as v2/imports writes it (`DatePickerPositioner` and
 * `DatePickerParts.Positioner` → `DatePicker.Positioner`), so a second run
 * reads its own output the same way.
 */
function v2Name(name: string): string {
  const [first, member] = name.split('.')
  const target = RENAME_TABLE.get(first)
  if (target?.kind === 'parts') return `${target.namespace}.${member}`
  if (target?.kind === 'member') return `${target.namespace}.${target.member}`
  return name
}

/** Members of a v1 abstraction that v2 kept: `Slider.Control`. */
const members = (component: string, names: string[]) =>
  names.map((name) => `${component}.${name}`)

/** Whether an element sets one of these props, or spreads props. */
const sets = (element: any, props: string[]) =>
  element.openingElement.attributes.some(
    (a: any) =>
      a.type === 'JSXSpreadAttribute' ||
      (a.type === 'JSXAttribute' && props.includes(a.name.name)),
  )

/** Whether an element has children: JSX ones, a `children` prop or a spread. */
const hasContent = (element: any) =>
  meaningful(element.children).length > 0 || sets(element, ['children'])

/** Whether an element sets a `children` prop by name. */
const hasChildrenProp = (element: any) =>
  element.openingElement.attributes.some(
    (a: any) => a.type === 'JSXAttribute' && a.name.name === 'children',
  )

/** An element with no props and no children: a patch that changes nothing. */
const isEmpty = (element: any) =>
  element.openingElement.attributes.length === 0 &&
  meaningful(element.children).length === 0

/**
 * Children React renders: not the whitespace JSX drops (text with a line
 * break), nor a JSX comment, which is an empty expression.
 */
export function meaningful(children: any[]): any[] {
  return directChildren(children).filter(
    (child) =>
      !(
        child.type === 'JSXText' &&
        child.value.trim() === '' &&
        child.value.includes('\n')
      ) &&
      !(
        child.type === 'JSXExpressionContainer' &&
        child.expression.type === 'JSXEmptyExpression'
      ),
  )
}

/**
 * A value-preserving path, as a key two uses can be compared by: `item`,
 * `props.item`, `items[0]`. `null` for anything that could compute another
 * value each time (a call, an operator). Optional chains, non-null
 * assertions and casts read the same value.
 */
function pathKey(node: any): string | null {
  switch (node?.type) {
    case 'Identifier':
      return node.name
    case 'TSNonNullExpression':
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
      return pathKey(node.expression)
    case 'MemberExpression':
    case 'OptionalMemberExpression': {
      const object = pathKey(node.object)
      // `item.label` and `item['label']` read the same property
      const property = node.computed
        ? typeof node.property.value === 'string' ||
          typeof node.property.value === 'number'
          ? String(node.property.value)
          : null
        : node.property.name
      return object === null || property === null
        ? null
        : `${object}[${JSON.stringify(property)}]`
    }
    default:
      return null
  }
}

/**
 * Whether a child is `{item.label}` (or `{item?.label}`) of the `item` the
 * element sets, with no spread after it that could set another.
 */
function isItemLabel(child: any, element: any): boolean {
  if (child.type !== 'JSXExpressionContainer') return false
  const attributes: any[] = element.openingElement.attributes
  const index = attributes.findLastIndex(
    (a) => a.type === 'JSXAttribute' && a.name.name === 'item',
  )
  const item = attributes[index]?.value
  if (
    item?.type !== 'JSXExpressionContainer' ||
    attributes.slice(index + 1).some((a) => a.type === 'JSXSpreadAttribute')
  ) {
    return false
  }
  const key = pathKey(item.expression)
  return key !== null && pathKey(child.expression) === `${key}["label"]`
}

/** Exactly one part child, and it's the child at `index` (`-1`: last). */
function onlyPartAt(children: Child[], index: number, names: string[]) {
  const parts = children.filter((child) => child.part)
  const at = children.at(index)
  return (
    parts.length === 1 && parts[0] === at && names.includes(at.name as string)
  )
}

const FIELD_LABELS = v1Parts('Field', ['Label'])
const OPTION_GROUP_LABELS = [
  'OptionGroupLabel',
  ...v1Parts('Select', ['ItemGroupLabel']),
]
const AVATAR_FALLBACKS = v1Parts('Avatar', ['Fallback'])
const AVATAR_IMAGES = v1Parts('Avatar', ['Image'])
const DATE_PICKER_POSITIONERS = v1Parts('DatePicker', ['Positioner'])
const SELECT_ITEM_PARTS = v1Parts('Select', ['ItemText', 'ItemIndicator'])

export const TOOLTIP_TRIGGERS = v1Parts('Tooltip', ['Trigger'])

/**
 * `asChild` with no value or `{true}`, and no spread after it that could
 * turn it off.
 */
function setsAsChild(element: any): boolean {
  const attributes: any[] = element.openingElement.attributes
  const index = attributes.findIndex(
    (a) => a.type === 'JSXAttribute' && a.name.name === 'asChild',
  )
  if (index === -1) return false
  const value = attributes[index].value
  const literal =
    value === null ||
    (value.type === 'JSXExpressionContainer' &&
      value.expression.type === 'BooleanLiteral' &&
      value.expression.value === true)
  return (
    literal &&
    !attributes.slice(index + 1).some((a) => a.type === 'JSXSpreadAttribute')
  )
}

/** `showPreview={false}`: the only value that made v1 render children. */
function hidesPreview(element: any) {
  const attribute = element.openingElement.attributes.find(
    (a: any) => a.type === 'JSXAttribute' && a.name.name === 'showPreview',
  )
  const value = attribute?.value?.expression
  return value?.type === 'BooleanLiteral' && value.value === false
}

/** `showPreview` left out (v1 defaulted it to true), bare or `{true}`. */
function showsPreview(element: any) {
  const attribute = element.openingElement.attributes.find(
    (a: any) => a.type === 'JSXAttribute' && a.name.name === 'showPreview',
  )
  const value = attribute?.value?.expression
  return (
    !attribute ||
    attribute.value === null ||
    (value?.type === 'BooleanLiteral' && value.value === true)
  )
}

export const PART_CHILDREN: PartChildRow[] = [
  // v1 `MenuContent` rendered `<MenuPositioner><MenuContentEl>{children}`;
  // `Menu.ContentGroup` patches its own positioner and drops the child's
  // children (`menu/content-group.tsx`).
  {
    parents: ['MenuContent'],
    parts: ['MenuPositioner'],
    rule: 'menu-content-positioner',
    message:
      "MenuContent is Menu.ContentGroup in v2, which renders its own Menu.Positioner and reads a direct Menu.Positioner child as props for it, dropping that child's children. Move the positioner props onto an empty <Menu.Positioner /> and its children into Menu.ContentGroup.",
    anchor: 'menu',
  },
  // v1 `Dialog` rendered its children inside `DialogContent`, after its own
  // backdrop and positioner, so these were a second backdrop or positioner
  // inside the content. v2 patches its own and drops a positioner's
  // children (`dialog/dialog.tsx`).
  {
    parents: ['Dialog'],
    parts: v1Parts('Dialog', ['Backdrop', 'Positioner']),
    rule: 'dialog-part-child',
    message:
      "v1 Dialog rendered a direct DialogBackdrop or DialogPositioner child inside its content, next to its own. v2 Dialog reads it as props for its own backdrop or positioner, and drops a positioner's children. Move the children into Dialog and keep the part, self-closing, only for its props.",
    anchor: 'dialog',
  },
  // v1 `DatePickerCalendar` dropped its children: it rendered the views as
  // its own. v2 renders them after the views and patches a positioner
  // (`date-picker/calendar.tsx`). v1 exported no flat views.
  {
    parents: ['DatePickerCalendar'],
    parts: DATE_PICKER_POSITIONERS,
    ignoredChildren: DATE_PICKER_POSITIONERS,
    drop: 'always',
    rule: 'date-picker-calendar-children',
    message:
      "v1 DatePickerCalendar ignored its children. v2 DatePicker.Calendar renders them after the day, month and year views, and reads a DatePicker.Positioner child as props for its positioner, without that child's children. Remove them to keep the v1 calendar.",
    anchor: 'children-are-part-overrides',
  },
  // v1 `Pagination` rendered its children before the item list, so these
  // were extra triggers or items. v2 hands them to the list as overrides:
  // an `Item` or `Ellipsis` patches every one and loses its `value`, `type`
  // and `index` (`pagination/pagination.tsx`). v1 `PrevTrigger` and
  // `NextTrigger` are other components, so they still render as content.
  {
    parents: ['Pagination'],
    parts: v1Parts('Pagination', [
      'PrevTrigger',
      'NextTrigger',
      'Item',
      'Ellipsis',
    ]),
    rule: 'pagination-part-child',
    message:
      'v1 Pagination rendered a direct PaginationPrevTrigger, PaginationNextTrigger, PaginationItem or PaginationEllipsis child before its list, as an extra element. v2 Pagination reads it as props for its own part: an Item or Ellipsis child patches every item or ellipsis, and its value, type and index are dropped. Render the extra element outside Pagination, or keep the child only to style the built-in part.',
    anchor: 'pagination',
  },
  // v1 `Avatar` rendered only its children when it had any. v2 patches its
  // own fallback and image with them, renders the other one from the
  // `fallback`, `src` and `alt` props, and drops both parts when there are
  // other children too (`avatar/avatar.tsx`). A fallback with children and
  // then an image, with none of those props, renders as v1 did.
  {
    parents: ['Avatar'],
    parts: [...AVATAR_FALLBACKS, ...AVATAR_IMAGES],
    same: (children, element) =>
      children.length === 2 &&
      AVATAR_FALLBACKS.includes(children[0].name as string) &&
      hasContent(children[0].node) &&
      AVATAR_IMAGES.includes(children[1].name as string) &&
      !sets(element, ['src', 'alt', 'fallback']),
    rule: 'avatar-part-child',
    message:
      'v1 Avatar rendered only its children, in their order. v2 Avatar reads a direct AvatarFallback or AvatarImage child as props for its own fallback or image, renders the other one from the fallback, src and alt props, and drops both when it has other children. Pass fallback, src and alt as props, or give it a fallback with children and then an image.',
    anchor: 'children-are-part-overrides',
  },
  // v1 `Admonition` rendered its children inside its description, so these
  // were nested there. v2 places them as its own parts: a heading moves
  // above the description, and a content or description child's children
  // replace the text (`admonition/admonition.tsx`).
  {
    parents: ['Admonition'],
    parts: v1Parts('Admonition', [
      'Indicator',
      'Content',
      'Heading',
      'Description',
    ]),
    rule: 'admonition-part-child',
    message:
      "v1 Admonition rendered its children inside its description, so this part was nested there. v2 Admonition reads a direct AdmonitionIndicator, AdmonitionContent, AdmonitionHeading or AdmonitionDescription child as that part: a heading moves above the description, and a content or description child's children replace the text. Use the heading prop, or check the layout.",
    anchor: 'children-are-part-overrides',
  },
  // v1 `Popover` rendered its children inside its content. v2 places these
  // as its own parts: the trigger leaves the content, an arrow child turns
  // the arrow on, and a positioner drops its children
  // (`popover/popover.tsx`).
  {
    parents: ['Popover'],
    parts: v1Parts('Popover', [
      'Trigger',
      'Positioner',
      'Content',
      'Arrow',
      'ArrowTip',
    ]),
    rule: 'popover-part-child',
    message:
      "v1 Popover rendered its children inside its content, so this part was nested there. v2 Popover reads a direct PopoverTrigger, PopoverPositioner, PopoverContent, PopoverArrow or PopoverArrowTip child as that part: a trigger moves out of the content, an arrow child shows the arrow, and a positioner's children are dropped. Use the trigger prop, and keep the part only for its props.",
    anchor: 'children-are-part-overrides',
  },
  // v1 `Select` rendered its children inside its dropdown content. v2
  // places these as its own parts, out of the dropdown, and drops a
  // positioner's children (`select/select.tsx`).
  {
    parents: ['Select'],
    parts: v1Parts('Select', [
      'Label',
      'Control',
      'Trigger',
      'ValueText',
      'Indicator',
      'ClearTrigger',
      'Positioner',
      'Content',
      'HiddenSelect',
    ]),
    rule: 'select-part-child',
    message:
      "v1 Select rendered its children inside its dropdown, so this part was there too. v2 Select reads a direct Label, Control, Trigger, ValueText, Indicator, ClearTrigger, Positioner, Content or HiddenSelect child as that part, out of the dropdown, and drops a positioner's children. Keep only the options as children, and the part only for its props.",
    anchor: 'children-are-part-overrides',
  },
  // v1 `Combobox` rendered its children inside its dropdown content. v2
  // places these as its own parts, out of the dropdown, and drops a
  // positioner's children (`combobox/combobox.tsx`).
  {
    parents: ['Combobox'],
    parts: [
      ...v1Parts('Combobox', [
        'Label',
        'Control',
        'Input',
        'ClearTrigger',
        'Trigger',
        'Positioner',
        'Content',
      ]),
      'ComboboxStartIcon',
    ],
    rule: 'combobox-part-child',
    message:
      "v1 Combobox rendered its children inside its dropdown, so this part was there too. v2 Combobox reads a direct Label, Control, StartIcon, Input, ClearTrigger, Trigger, Positioner or Content child as that part, out of the dropdown, and drops a positioner's children. Keep only the items as children, use the label and startIcon props, and keep the part only for its props.",
    anchor: 'children-are-part-overrides',
  },
  // v1 `ComboItemGroup` rendered its own label from `label`, then its
  // children. `Combobox.ItemGroupWithLabel` patches its label with a label
  // child, so one of the two labels is gone
  // (`combobox/item-group-with-label.tsx`).
  {
    parents: ['ComboItemGroup'],
    parts: v1Parts('Combobox', ['ItemGroupLabel']),
    rule: 'combobox-item-group-label-child',
    message:
      'v1 ComboItemGroup rendered its own label from the label prop, then this label. Combobox.ItemGroupWithLabel reads a direct ComboboxItemGroupLabel child as its label, so only one label renders. Keep one: the label prop, or the child.',
    anchor: 'children-are-part-overrides',
  },
  // v1 `ComboItemWithIndicator` rendered its check indicator, then its
  // children. `Combobox.ItemWithIndicator` patches its indicator with an
  // indicator child (`combobox/item-with-indicator.tsx`).
  {
    parents: ['ComboItemWithIndicator'],
    parts: v1Parts('Combobox', ['ItemIndicator']),
    rule: 'combobox-item-indicator-child',
    message:
      "v1 ComboItemWithIndicator rendered its own check indicator, then this one. Combobox.ItemWithIndicator reads a direct ComboboxItemIndicator child as its indicator, so only one renders, with this child's children instead of the check icon.",
    anchor: 'children-are-part-overrides',
  },
  // v1 `Option` showed `item.label` and dropped its children. v2 `Option`
  // (`Select.ItemWithIndicator`) shows them instead of the label, and
  // patches a text or indicator child (`select/item-with-indicator.tsx`).
  // A lone `{item.label}` child, of the element's own `item`, is the text v1
  // rendered (`v1.9.0:select/option.tsx`), so it renders as v1 did.
  {
    parents: ['Option'],
    parts: SELECT_ITEM_PARTS,
    ignoredChildren: SELECT_ITEM_PARTS,
    same: (children, element) =>
      children.length === 1 && isItemLabel(children[0].node, element),
    drop: 'v1',
    rule: 'select-option-children',
    message:
      "v1 Option ignored its children and showed the item's label. v2 Option shows its children instead of the label, and reads a SelectItemText or SelectItemIndicator child as that part. Remove them to keep the v1 label.",
    anchor: 'children-are-part-overrides',
  },
  // v1 `OptionGroup` was the bare `SelectItemGroup`, so a label rendered
  // where it was. v2 `OptionGroup` (`Select.ItemGroupWithLabel`) reads every
  // label child into its one label, first, and skips an empty one
  // (`select/item-group-with-label.tsx`). One label with children, first,
  // renders as v1 did.
  {
    parents: ['OptionGroup'],
    parts: OPTION_GROUP_LABELS,
    same: (children) =>
      onlyPartAt(children, 0, OPTION_GROUP_LABELS) &&
      hasContent(children[0].node),
    rule: 'option-group-label-child',
    message:
      "v1 OptionGroup rendered its children in their order. v2 OptionGroup is Select.ItemGroupWithLabel, which reads OptionGroupLabel children as its one label: it moves to the top, several merge into one, and an empty one isn't rendered. Keep one label with children, first, or use the label prop.",
    anchor: 'children-are-part-overrides',
  },
  // v1 `Slider` rendered its children in a row above the control. v2 moves
  // these into the control as its own parts, and a control or track child's
  // children replace the built-in track and thumbs (`slider/slider.tsx`).
  // `Slider.Label` and `Slider.ValueText` still render in the row.
  {
    parents: ['Slider'],
    parts: [
      ...v1Parts(
        'Slider',
        [
          'Control',
          'Track',
          'Range',
          'Thumb',
          'MarkerGroup',
          'Marker',
          'MarkerIndicator',
          'DraggingIndicator',
          'HiddenInput',
        ],
        false,
      ),
      ...members('Slider', [
        'Control',
        'Track',
        'Range',
        'Thumb',
        'Thumbs',
        'Marks',
        'MarkerGroup',
        'Marker',
        'MarkerIndicator',
        'DraggingIndicator',
        'HiddenInput',
      ]),
    ],
    rule: 'slider-part-child',
    message:
      "v1 Slider rendered its children in a row above the control. v2 Slider reads a direct Control, Track, Range, Thumb, Thumbs, Marks, MarkerGroup, Marker, MarkerIndicator, DraggingIndicator or HiddenInput child as that part, inside the control, and a Control or Track child's children replace the built-in track and thumbs. Move it out of Slider, or keep it only for its props.",
    anchor: 'slider',
  },
  // v1 `Marquee` rendered its children inside its scrolling content. v2
  // reads these as its own parts: an edge only styles the edges `edges`
  // turns on, so without it nothing renders, and a viewport drops its
  // children (`marquee/marquee.tsx`). `Marquee.Item` is still content.
  {
    parents: ['Marquee'],
    parts: [
      ...v1Parts('Marquee', ['Edge', 'Viewport', 'Content'], false),
      ...members('Marquee', ['Edge', 'Viewport', 'Content']),
    ],
    rule: 'marquee-part-child',
    message:
      "v1 Marquee rendered its children inside its scrolling content. v2 Marquee reads a direct Edge, Viewport or Content child as that part: an Edge child only styles the edges the edges prop turns on, and renders nothing without it, and a Viewport child's children are dropped. Set edges, or move the child into a Marquee.Item.",
    anchor: 'children-are-part-overrides',
  },
  // With `showPreview={false}`, v1 `FileUploader` rendered its children
  // after the dropzone. v2 places these as its own parts: a label moves to
  // the top, a clear trigger after the other children, and the rest patch
  // the dropzone or input (`file-upload/file-upload.tsx`). A clear trigger
  // that's already the last child renders as v1 did.
  {
    parents: ['FileUploader'],
    when: hidesPreview,
    parts: v1Parts('FileUpload', [
      'Label',
      'Dropzone',
      'Icon',
      'Heading',
      'Description',
      'ClearTrigger',
      'HiddenInput',
    ]),
    same: (children) =>
      onlyPartAt(children, -1, v1Parts('FileUpload', ['ClearTrigger'])),
    rule: 'file-uploader-part-child',
    message:
      'With showPreview={false}, v1 FileUploader rendered its children after the dropzone, in their order. v2 FileUploader reads a direct Label, Dropzone, Icon, Heading, Description, ClearTrigger or HiddenInput child as that part: a label moves to the top, a clear trigger after the other children, and the others patch the built-in dropzone or input. Check the order and the dropzone.',
    anchor: 'children-are-part-overrides',
  },
  // Otherwise v1 `FileUploader` dropped its children: it rendered the
  // preview in their place. v2 renders them after the preview.
  {
    parents: ['FileUploader'],
    when: (element) => !hidesPreview(element),
    parts: [],
    // An empty patch of these leaves them as they were; a label or a clear
    // trigger is rendered as soon as it's there
    ignoredChildren: v1Parts('FileUpload', [
      'Dropzone',
      'Icon',
      'Heading',
      'Description',
      'HiddenInput',
    ]),
    // `showPreview={flag}` may be false, when v1 rendered them
    drop: 'v1',
    dropWhen: showsPreview,
    rule: 'file-uploader-children',
    message:
      'v1 FileUploader dropped its children unless showPreview was false. v2 FileUploader renders them after the file list, and reads part children as patches. Remove them to keep the v1 render, or set showPreview={false} if they replace the list.',
    anchor: 'children-are-part-overrides',
  },
  // v1 `Field` rendered its children between its label and its helper row.
  // v2 places these as its own parts: in the label or the helper row, with
  // one label, and the helper text hidden while invalid (`field/field.tsx`).
  // One label with children, first, and no `label`, `hideLabel` or spread on
  // the Field, renders as v1 did.
  {
    parents: ['Field'],
    parts: v1Parts('Field', [
      'Label',
      'RequiredIndicator',
      'HelperText',
      'ErrorText',
    ]),
    same: (children, element) =>
      onlyPartAt(children, 0, FIELD_LABELS) &&
      hasContent(children[0].node) &&
      !sets(element, ['label', 'hideLabel']),
    rule: 'field-part-child',
    message:
      'v1 Field rendered its children in place, between its label and its helper text. v2 Field reads a direct FieldLabel, FieldRequiredIndicator, FieldHelperText or FieldErrorText child as that part: it moves into the label or the helper row, a second label (or one next to the label prop) is dropped, and the helper text hides while invalid. Use the label, helperText and errorText props, or put one label first.',
    anchor: 'field',
  },
  // v1 `Tooltip` wrapped its children in its own trigger with `asChild`
  // (`v1.9.0:tooltip/tooltip.tsx`), so a `TooltipTrigger` child became that
  // trigger: one `<button>` with both sets of props. v2 reads it as a patch
  // for its trigger and renders the patch's children with `asChild`
  // (`tooltip/tooltip.tsx`): text children render no trigger, and an icon
  // child becomes the trigger itself, without the button. v2/imports
  // rewrites the certain cases first (`rewriteTooltipTriggers`), and a
  // trigger child that already had `asChild` renders as v1 did: v1 passed
  // both sets of props down to its child, as v2 does. The other parts
  // were inside the trigger in v1, which only took one child.
  {
    parents: ['Tooltip'],
    parts: v1Parts('Tooltip', [
      'Trigger',
      'Positioner',
      'Content',
      'Arrow',
      'ArrowTip',
    ]),
    same: (children) =>
      children.length === 1 &&
      TOOLTIP_TRIGGERS.includes(children[0].name as string) &&
      setsAsChild(children[0].node),
    rule: 'tooltip-part-child',
    message:
      "v1 Tooltip made a direct TooltipTrigger child its trigger: one button with both sets of props. v2 Tooltip reads it as props for its own trigger and renders that child's children as the trigger, with asChild: text renders no trigger, and an icon becomes the trigger without a button. Put the content in an element (<Tooltip.Trigger asChild><button>…</button></Tooltip.Trigger>), or pass it to Tooltip directly.",
    anchor: 'tooltip',
  },
  // v1 `CircularProgress` dropped its children: its own JSX children
  // replaced the ones in the props it spread on the root
  // (`v1.9.0:circular-progress/circular-progress.tsx`). v2 renders them in
  // the info group and reads parts as patches
  // (`circular-progress/circular-progress.tsx`). An empty patch changes
  // nothing.
  {
    parents: ['CircularProgress'],
    parts: [],
    ignoredChildren: [
      'CircularProgressCircle',
      'CircularProgressCircleTrack',
      'CircularProgressCircleRange',
      'CircularProgressInfoGroup',
      'CircularProgressValueText',
      'CircularProgressLabel',
    ],
    drop: 'v1',
    rule: 'circular-progress-children',
    message:
      'v1 CircularProgress ignored its children. v2 CircularProgress renders them after the label, and reads a Circle, CircleTrack, CircleRange, InfoGroup, ValueText or Label child as that part. Remove them to keep the v1 render, or use the label prop.',
    anchor: 'children-are-part-overrides',
  },
  // v1 `ProgressBar` dropped its children the same way
  // (`v1.9.0:progress/progress-bar.tsx`). v2 renders them after the bar,
  // and a `ProgressBar.Bar` child patches the bar (`progress/progress-bar.tsx`).
  {
    parents: ['ProgressBar'],
    parts: [],
    ignoredChildren: ['ProgressBarBar'],
    drop: 'v1',
    rule: 'progress-bar-children',
    message:
      'v1 ProgressBar ignored its children. v2 ProgressBar renders them after the bar, and reads a ProgressBar.Bar child as props for its bar. Remove them to keep the v1 render.',
    anchor: 'children-are-part-overrides',
  },
  // v1 `DialogCloseIconTrigger` rendered its own icon button with `asChild`,
  // which replaced the children it spread on the trigger
  // (`v1.9.0:dialog/close-icon-trigger.tsx`). v2 renders them in the button
  // instead of the close icon (`dialog/close-icon-trigger.tsx`).
  {
    parents: ['DialogCloseIconTrigger'],
    parts: [],
    ignoredChildren: [],
    drop: 'always',
    rule: 'dialog-close-icon-trigger-children',
    message:
      'v1 DialogCloseIconTrigger always showed the close icon and ignored its children. v2 Dialog.CloseIconTrigger shows children instead of the icon, and the spread here can pass some: remove these children, and pass none in the spread, to keep the icon.',
    anchor: 'dialog',
  },
  // v1 `FieldStatusIndicator` rendered the invalid icon, or `fallback`,
  // after spreading its props, so its children were dropped
  // (`v1.9.0:field/status-indicator.tsx`). `Field.StatusIndicatorWithIcon`
  // shows them instead of the icon while the field is invalid
  // (`field/status-indicator-with-icon.tsx`).
  {
    parents: ['FieldStatusIndicator', 'FieldParts.StatusIndicator'],
    parts: [],
    ignoredChildren: [],
    drop: 'always',
    rule: 'field-status-indicator-children',
    message:
      'v1 FieldStatusIndicator always showed the invalid icon (or its fallback) and ignored its children. v2 Field.StatusIndicatorWithIcon shows children instead of the icon while the field is invalid, and the spread here can pass some: remove these children, and pass none in the spread, to keep the icon.',
    anchor: 'field',
  },
]

/** A child name that's a member of a v1 abstraction v2 kept: `Slider.Control`. */
const isSharedMember = (name: string) =>
  name.includes('.') && !name.split('.')[0].endsWith('Parts')

/**
 * Flag the abstractions whose direct children v2 reads as a part. Runs
 * before v2/imports rewrites the names, so a child's v1 name is known.
 */
export function flagPartChildren(
  j: JSCodeshift,
  root: Collection,
  context: TransformContext,
): boolean {
  let changed = false
  /** Names in dropped children, whose imports may be unused now. */
  const dropped = new Set<string>()
  const v1Name = v1JsxNames(j, root)
  const rows = new Map<string, PartChildRow[]>()
  for (const row of PART_CHILDREN) {
    for (const parent of row.parents) {
      rows.set(parent, [...(rows.get(parent) ?? []), row])
    }
  }

  // `Slider.Control` is v1 or v2 code: v2 only on evidence (Cerberus 2 in
  // package.json and no v1 import left in the file)
  let v2Code: boolean | undefined
  const isV2 = () => {
    if (v2Code === undefined) {
      const major = cerberusMajor(context)
      v2Code = major !== null && major >= 2 && !importsV1Names(j, root)
    }
    return v2Code
  }
  // A v1 import in the file, or Cerberus 1 in package.json: v1 code
  let v1Code: boolean | undefined
  const isV1 = () => {
    if (v1Code === undefined) {
      const major = cerberusMajor(context)
      v1Code = importsV1Names(j, root) || (major !== null && major < 2)
    }
    return v1Code
  }

  root.find(j.JSXElement).forEach((path: ASTPath<any>) => {
    const element = path.node
    const parent = v1Name(element.openingElement.name)
    for (const row of (parent && rows.get(parent)) || []) {
      if (row.when && !row.when(element)) continue
      const children: Child[] = meaningful(element.children).map((node) => {
        const name =
          node.type === 'JSXElement'
            ? v1Name(node.openingElement.name)
            : undefined
        const part =
          name !== undefined &&
          row.parts.includes(name) &&
          !(isSharedMember(name) && isV2())
        return { node, name, part }
      })
      const noOps = row.ignoredChildren?.flatMap((name) => [name, v2Name(name)])
      // A `children` prop is ignored as v1 ignored JSX children
      const differs =
        (noOps
          ? children.some(
              (child) =>
                !(noOps.includes(child.name as string) && isEmpty(child.node)),
            ) || hasChildrenProp(element)
          : children.some((child) => child.part)) &&
        !row.same?.(children, element)
      if (!differs) continue
      const attributes: any[] = element.openingElement.attributes
      if (
        row.drop &&
        (row.drop === 'always' || isV1()) &&
        (!row.dropWhen || row.dropWhen(element)) &&
        !attributes.some((a) => a.type === 'JSXSpreadAttribute')
      ) {
        dropChildren(element, parent as string)
        continue
      }
      context.flag(
        lineOf(element.openingElement),
        row.rule,
        row.message,
        guide(row.anchor),
      )
    }
  })
  // An icon only the dropped children used
  if (dropped.size) pruneUnusedImports(j, root, dropped)
  return changed

  /** Drop JSX children and a `children` prop, which v1 ignored. */
  function dropChildren(element: any, name: string) {
    const opening = element.openingElement
    const childrenProp = opening.attributes.find(
      (a: any) => a.type === 'JSXAttribute' && a.name.name === 'children',
    )
    const removed = childrenProp
      ? [...element.children, childrenProp]
      : element.children
    for (const used of namesIn(j, removed)) dropped.add(used)
    if (childrenProp) {
      opening.attributes.splice(opening.attributes.indexOf(childrenProp), 1)
    }
    element.children = []
    element.closingElement = null
    opening.selfClosing = true
    context.edit(lineOf(opening), `<${name}>…</${name}>`, `<${name} />`)
    changed = true
  }
}
