/**
 * Small pieces of v1 code, and nothing about what the codemod does with them:
 * `behavior.test.ts` runs it on each one and writes the result to
 * `.agents/codemod-behavior.md`. Add a sample when the codemod handles a new
 * case, then re-record.
 */
export interface Sample {
  /** What's special about it, in a few words. */
  when: string
  /** v1 names it imports from `@cerberus-design/react`. */
  imports?: string
  /** Another import line. */
  also?: string
  /** One JSX element (it can read `p`, the component's props), or a whole file. */
  code: string
  /** The path of a whole file. Without it, `code` is JSX. */
  file?: string
  /** The issue about it, when the codemod gets it wrong without a TODO. */
  issue?: number
}

/** By component. */
export const COMPONENT_SAMPLES: Record<string, Sample[]> = {
  Accordion: [
    {
      when: 'ItemGroup with size',
      imports: 'Accordion, AccordionItemGroup',
      code: '<Accordion><AccordionItemGroup size="sm" value="a" heading="A">One</AccordionItemGroup></Accordion>',
    },
    {
      when: 'no value',
      imports: 'Accordion, AccordionItemGroup',
      code: '<Accordion><AccordionItemGroup heading="Shipping">One</AccordionItemGroup></Accordion>',
    },
    {
      when: 'two sizes',
      imports: 'Accordion, AccordionItemGroup',
      code: '<Accordion><AccordionItemGroup size="sm" value="a" heading="A">1</AccordionItemGroup><AccordionItemGroup size="lg" value="b" heading="B">2</AccordionItemGroup></Accordion>',
    },
  ],
  Admonition: [
    {
      when: 'icon and heading prop',
      imports: 'Admonition',
      code: '<Admonition palette="info" heading="Note" icon={<b>i</b>}>Text</Admonition>',
    },
    {
      when: 'icon may be false',
      imports: 'Admonition',
      code: '<Admonition heading="Note" icon={p.show && <b>i</b>}>Text</Admonition>',
    },
    {
      when: 'heading child',
      imports: 'Admonition, AdmonitionHeading',
      code: '<Admonition><AdmonitionHeading>Note</AdmonitionHeading>Text</Admonition>',
    },
  ],
  Avatar: [
    {
      when: 'src and fallback props',
      imports: 'Avatar',
      code: '<Avatar src="/a.png" alt="Ann" fallback="AB" />',
    },
    {
      when: 'fallback then image',
      imports: 'Avatar, AvatarFallback, AvatarImage',
      code: '<Avatar><AvatarFallback>AB</AvatarFallback><AvatarImage src="/a.png" alt="Ann" /></Avatar>',
    },
    {
      when: 'image child alone',
      imports: 'Avatar, AvatarImage',
      code: '<Avatar><AvatarImage src="/a.png" alt="Ann" /></Avatar>',
    },
    {
      when: 'useAvatarContext',
      imports: 'useAvatarContext',
      code: '<i>{useAvatarContext().loaded}</i>',
    },
  ],
  Button: [
    {
      when: 'shape, icon, group',
      imports: 'Button, ButtonIcon, ButtonGroup',
      code: '<ButtonGroup><Button shape="default"><ButtonIcon />Save</Button></ButtonGroup>',
    },
    {
      when: 'group shape default',
      imports: 'ButtonGroup, Button',
      code: '<ButtonGroup shape="default"><Button>Save</Button></ButtonGroup>',
    },
  ],
  Carousel: [
    {
      when: 'showIndicators',
      imports: 'Carousel',
      code: '<Carousel.Root slideCount={2} showIndicators><Carousel.Items /></Carousel.Root>',
    },
  ],
  Checkbox: [
    {
      when: 'plain',
      imports: 'Checkbox',
      code: '<Checkbox ids={{ control: "a" }}>Agree</Checkbox>',
    },
    {
      when: 'size on control',
      imports: 'CheckboxRoot, CheckboxControl, CheckboxLabel',
      code: '<CheckboxRoot><CheckboxControl size="sm" /><CheckboxLabel>Agree</CheckboxLabel></CheckboxRoot>',
      issue: 2963,
    },
    {
      when: 'raw parts',
      imports:
        'CheckboxRoot, CheckboxControl, CheckboxLabel, CheckboxHiddenInput',
      code: '<CheckboxRoot size="sm"><CheckboxHiddenInput /><CheckboxControl /><CheckboxLabel>Agree</CheckboxLabel></CheckboxRoot>',
    },
  ],
  CircularProgress: [
    {
      when: 'plain',
      imports: 'CircularProgress',
      code: '<CircularProgress now={40} label="Done" />',
    },
    {
      when: 'children',
      imports: 'CircularProgress',
      code: '<CircularProgress now={40} label="Done">Hi</CircularProgress>',
    },
    {
      when: 'bgStyle',
      imports: 'CircularProgress',
      code: '<CircularProgress now={40} label="Done" bgStyle="filled" />',
    },
  ],
  Clipboard: [
    {
      when: 'object parts',
      imports: 'Clipboard',
      code: '<Clipboard.Root value="a"><Clipboard.Control><Clipboard.Input /><Clipboard.Trigger /></Clipboard.Control></Clipboard.Root>',
    },
    {
      when: 'indicator children',
      imports: 'Clipboard',
      code: '<Clipboard.Root value="a"><Clipboard.Indicator>x</Clipboard.Indicator></Clipboard.Root>',
    },
    {
      when: 'copy text children',
      imports: 'Clipboard',
      code: '<Clipboard.Root value="a"><Clipboard.CopyText>x</Clipboard.CopyText></Clipboard.Root>',
    },
  ],
  Collapsible: [
    {
      when: 'effect',
      imports: 'CollapsibleRoot, CollapsibleTrigger, CollapsibleContent',
      code: '<CollapsibleRoot><CollapsibleTrigger>Open</CollapsibleTrigger><CollapsibleContent effect="glow">Hi</CollapsibleContent></CollapsibleRoot>',
    },
    {
      when: 'no root here',
      imports: 'CollapsibleContent',
      code: '<CollapsibleContent effect="glow">Hi</CollapsibleContent>',
    },
  ],
  Combobox: [
    {
      when: 'items',
      imports:
        'Combobox, ComboItemGroup, ComboItemWithIndicator, ComboItemText',
      code: '<Combobox collection={p.c} label="City"><ComboItemGroup label="GR">{p.items.map((i: any) => <ComboItemWithIndicator key={i.value} item={i}>{i.label}</ComboItemWithIndicator>)}</ComboItemGroup></Combobox>',
    },
    {
      when: 'label child',
      imports: 'Combobox, ComboboxLabel',
      code: '<Combobox collection={p.c}><ComboboxLabel>City</ComboboxLabel></Combobox>',
    },
    {
      when: 'second group label',
      imports: 'ComboItemGroup, ComboboxItemGroupLabel',
      code: '<ComboItemGroup label="GR"><ComboboxItemGroupLabel>Greece</ComboboxItemGroupLabel></ComboItemGroup>',
    },
    {
      when: 'second indicator',
      imports: 'ComboItemWithIndicator, ComboboxItemIndicator',
      code: '<ComboItemWithIndicator item={p.i}><ComboboxItemIndicator>x</ComboboxItemIndicator></ComboItemWithIndicator>',
    },
  ],
  DatePicker: [
    {
      when: 'plain',
      imports:
        'DatePicker, DatePickerLabel, DatePickerInput, DatePickerCalendar',
      code: '<DatePicker><DatePickerLabel>Start</DatePickerLabel><DatePickerInput /><DatePickerCalendar /></DatePicker>',
    },
    {
      when: 'range',
      imports: 'RangePickerInput, DatePicker',
      code: '<DatePicker selectionMode="range"><RangePickerInput /></DatePicker>',
    },
  ],
  Dialog: [
    {
      when: 'whole dialog',
      imports:
        'Dialog, DialogProvider, DialogTrigger, DialogHeading, DialogCloseIconTrigger',
      code: '<DialogProvider lazyLoad><DialogTrigger asChild><button>Open</button></DialogTrigger><Dialog size="sm"><DialogHeading>T</DialogHeading><DialogCloseIconTrigger>x</DialogCloseIconTrigger></Dialog></DialogProvider>',
    },
    {
      when: 'root elsewhere',
      imports: 'Dialog',
      code: '<Dialog size="sm">Hi</Dialog>',
    },
    {
      when: 'positioner child',
      imports: 'Dialog, DialogProvider, DialogPositioner',
      code: '<DialogProvider><Dialog><DialogPositioner>Hi</DialogPositioner></Dialog></DialogProvider>',
    },
    {
      when: 'close icon with spread',
      imports: 'DialogCloseIconTrigger',
      code: '<DialogCloseIconTrigger {...p}>x</DialogCloseIconTrigger>',
    },
    {
      when: 'backdrop child',
      imports: 'Dialog, DialogProvider, DialogBackdrop',
      code: '<DialogProvider><Dialog><DialogBackdrop />Hi</Dialog></DialogProvider>',
    },
  ],
  Field: [
    {
      when: 'props',
      imports: 'Field, Input',
      code: '<Field label="Email" helperText="Hi"><Input /></Field>',
    },
    {
      when: 'label first',
      imports: 'Field, FieldLabel, Input',
      code: '<Field><FieldLabel>Email</FieldLabel><Input /></Field>',
    },
    {
      when: 'hidden label',
      imports: 'Field, FieldLabel, Input',
      code: '<Field><FieldLabel hideLabel>Email</FieldLabel><Input /></Field>',
    },
    {
      when: 'raw parts',
      imports: 'FieldRoot, FieldLabel, FieldHelperText, Input',
      code: '<FieldRoot><FieldLabel>Email</FieldLabel><Input /><FieldHelperText>Hi</FieldHelperText></FieldRoot>',
    },
    {
      when: 'helper text child',
      imports: 'Field, FieldHelperText, Input',
      code: '<Field label="Email"><Input /><FieldHelperText>Hi</FieldHelperText></Field>',
    },
    {
      when: 'hideLabel variable',
      imports: 'Field, FieldLabel, Input',
      code: '<Field><FieldLabel hideLabel={p.hide}>Email</FieldLabel><Input /></Field>',
    },
    {
      when: 'required label',
      imports: 'Field, FieldRoot, FieldLabel, FieldRequiredIndicator, Input',
      code: '<FieldRoot required><FieldLabel>Email<FieldRequiredIndicator /></FieldLabel><Input /></FieldRoot>',
    },
    {
      when: 'error text',
      imports: 'FieldRoot, FieldLabel, FieldErrorText, Input',
      code: '<FieldRoot invalid><FieldLabel>Email</FieldLabel><Input /><FieldErrorText>{p.error}</FieldErrorText></FieldRoot>',
    },
  ],
  Fieldset: [
    {
      when: 'legend usage',
      imports: 'FieldsetRoot, FieldsetLegend',
      code: '<FieldsetRoot><FieldsetLegend usage="hidden">Hi</FieldsetLegend></FieldsetRoot>',
    },
    {
      when: 'no root here',
      imports: 'FieldsetLegend',
      code: '<FieldsetLegend usage="hidden">Hi</FieldsetLegend>',
    },
  ],
  FileStatus: [
    {
      when: 'plain',
      imports: 'FileStatus',
      code: '<FileStatus id="a" file="a.png" status="done" now={100} onClick={p.x} />',
    },
    {
      when: 'recipe status',
      imports: 'FileStatus',
      code: '<div className={fileStatus({ status: "done" }).root} />',
      also: "import { fileStatus } from 'styled-system/recipes'",
    },
  ],
  FileUpload: [
    {
      when: 'plain',
      imports: 'FileUploader',
      code: '<FileUploader heading="Upload" />',
    },
    {
      when: 'children, may preview',
      imports: 'FileUploader',
      code: '<FileUploader heading="Upload" showPreview={p.show}>Hi</FileUploader>',
    },
    {
      when: 'children, preview',
      imports: 'FileUploader',
      code: '<FileUploader heading="Upload">Hi</FileUploader>',
    },
    {
      when: 'FileUploadContent',
      imports: 'FileUploadContent',
      code: '<FileUploadContent>Hi</FileUploadContent>',
    },
    {
      when: 'part child no preview',
      imports: 'FileUploader, FileUploadHeading',
      code: '<FileUploader heading="Upload" showPreview={false}><FileUploadHeading>Hi</FileUploadHeading></FileUploader>',
    },
  ],
  IconButton: [
    {
      when: 'plain',
      imports: 'IconButton',
      code: '<IconButton ariaLabel="x" palette="secondaryAction"><i /></IconButton>',
    },
  ],
  Marquee: [
    {
      when: 'items',
      imports: 'Marquee, MarqueeItem',
      code: '<Marquee><MarqueeItem>Hi</MarqueeItem></Marquee>',
    },
    {
      when: 'edge child',
      imports: 'Marquee, MarqueeEdge',
      code: '<Marquee><MarqueeEdge side="start" />Hi</Marquee>',
    },
  ],
  Menu: [
    {
      when: 'whole menu',
      imports:
        'Menu, MenuTrigger, MenuContent, MenuItem, MenuGroupLabel, MenuItemGroup, Button',
      code: '<Menu><MenuTrigger><Button>Open</Button></MenuTrigger><MenuContent><MenuItemGroup><MenuGroupLabel>G</MenuGroupLabel><MenuItem value="a">A</MenuItem></MenuItemGroup></MenuContent></Menu>',
    },
    {
      when: 'trigger as value',
      imports: 'MenuTrigger',
      code: '<p.C as={MenuTrigger} />',
    },
    {
      when: 'positioner child',
      imports: 'MenuContent, MenuPositioner',
      code: '<MenuContent><MenuPositioner>Hi</MenuPositioner></MenuContent>',
    },
    {
      when: 'indicator',
      imports: 'Menu, MenuTrigger, MenuContent, MenuItem, MenuIndicator',
      code: '<Menu><MenuTrigger><button>Open<MenuIndicator /></button></MenuTrigger><MenuContent><MenuItem value="a">A</MenuItem></MenuContent></Menu>',
    },
  ],
  Notification: [
    {
      when: 'flat parts',
      imports: 'NotificationHeading, NotificationDescription',
      code: '<div><NotificationHeading>A</NotificationHeading><NotificationDescription>B</NotificationDescription></div>',
    },
    {
      when: 'provider',
      imports: 'NotificationCenter',
      code: '<NotificationCenter />',
    },
  ],
  NumberInput: [
    {
      when: 'plain',
      imports: 'NumberInput',
      code: '<NumberInput defaultValue="1" />',
    },
    {
      when: 'children',
      imports: 'NumberInput',
      code: '<NumberInput defaultValue="1">Hi</NumberInput>',
      issue: 2963,
    },
  ],
  Pagination: [
    { when: 'plain', imports: 'Pagination', code: '<Pagination count={9} />' },
    {
      when: 'context spread',
      imports: 'PaginationParts, ItemList, PrevTrigger, NextTrigger',
      code: '<PaginationParts.Root count={9}><PrevTrigger /><PaginationParts.Context>{(pg: any) => <ItemList {...pg} />}</PaginationParts.Context><NextTrigger /></PaginationParts.Root>',
    },
    {
      when: 'other props',
      imports: 'ItemList',
      code: '<ItemList {...p} className="x" />',
    },
    {
      when: 'trigger child',
      imports: 'Pagination, PaginationPrevTrigger',
      code: '<Pagination count={9}><PaginationPrevTrigger>x</PaginationPrevTrigger></Pagination>',
    },
  ],
  PinInput: [
    {
      when: 'plain',
      imports: 'PinInput',
      code: '<PinInput length={4} size="sm" />',
    },
    {
      when: 'children',
      imports: 'PinInput',
      code: '<PinInput length={4}>Hi</PinInput>',
      issue: 2963,
    },
    {
      when: 'size on input, no root',
      imports: 'PinInputInput',
      code: '<PinInputInput index={0} size="sm" />',
    },
  ],
  Popover: [
    {
      when: 'trigger prop',
      imports: 'Popover',
      code: '<Popover trigger={<button>Open</button>}>Hi</Popover>',
    },
    {
      when: 'trigger child',
      imports: 'Popover, PopoverTrigger',
      code: '<Popover><PopoverTrigger>Open</PopoverTrigger></Popover>',
    },
  ],
  ProgressBar: [
    { when: 'plain', imports: 'ProgressBar', code: '<ProgressBar now={3} />' },
    {
      when: 'children',
      imports: 'ProgressBar',
      code: '<ProgressBar now={3}>Hi</ProgressBar>',
    },
    {
      when: 'children, spread',
      imports: 'ProgressBar',
      code: '<ProgressBar now={3} {...p}>Hi</ProgressBar>',
    },
  ],
  RadioGroup: [
    {
      when: 'plain',
      imports: 'RadioGroup, Radio',
      code: '<RadioGroup><Radio value="a">A</Radio></RadioGroup>',
    },
    {
      when: 'parts',
      imports: 'RadioGroupRoot, RadioGroupItem',
      code: '<RadioGroupRoot><RadioGroupItem value="a">A</RadioGroupItem></RadioGroupRoot>',
    },
  ],
  Rating: [
    { when: 'plain', imports: 'Rating', code: '<Rating name="a" count={5} />' },
    {
      when: 'provider',
      imports: 'RatingGroupRootProvider',
      code: '<RatingGroupRootProvider value={p.r}>Hi</RatingGroupRootProvider>',
    },
  ],
  Select: [
    {
      when: 'options',
      imports: 'Select, Option',
      code: '<Select collection={p.c} label="City">{p.items.map((i: any) => <Option key={i.value} item={i} />)}</Select>',
    },
    {
      when: 'option children',
      imports: 'Select, Option',
      code: '<Select collection={p.c} label="City">{p.items.map((i: any) => <Option key={i.value} item={i}>{i.label}</Option>)}</Select>',
    },
    {
      when: 'parts, one size',
      imports: 'SelectRoot, SelectTrigger, SelectContent',
      code: '<SelectRoot size="sm" collection={p.c}><SelectTrigger size="sm" /><SelectContent size="sm">Hi</SelectContent></SelectRoot>',
    },
    {
      when: 'content size only',
      imports: 'SelectRoot, SelectContent',
      code: '<SelectRoot collection={p.c}><SelectContent size="lg">Hi</SelectContent></SelectRoot>',
    },
    {
      when: 'label child',
      imports: 'Select, SelectLabel',
      code: '<Select collection={p.c}><SelectLabel>City</SelectLabel></Select>',
    },
    {
      when: 'group label second',
      imports: 'OptionGroup, OptionGroupLabel, Option',
      code: '<OptionGroup><Option item={p.i} /><OptionGroupLabel>G</OptionGroupLabel></OptionGroup>',
    },
  ],
  Slider: [
    { when: 'plain', imports: 'Slider', code: '<Slider label="V" />' },
    {
      when: 'control child',
      imports: 'Slider, SliderControl',
      code: '<Slider><SliderControl>Hi</SliderControl></Slider>',
    },
    {
      when: 'thumbs value',
      imports: 'Slider',
      code: '<Slider.Root><Slider.Thumbs value={[1]} direction="ltr" /></Slider.Root>',
    },
    {
      when: 'thumbs usage',
      imports: 'Slider',
      code: '<Slider.Root><Slider.Thumbs usage="filled" /></Slider.Root>',
    },
  ],
  SplitButton: [
    {
      when: 'shape',
      imports: 'SplitButton',
      code: '<SplitButton action={{ children: "Go" }} shape="default">Hi</SplitButton>',
    },
  ],
  Table: [
    {
      when: 'flat parts',
      imports: 'Table, Thead, Tbody, Tr, Th, Td',
      code: '<Table.Root caption="Users"><Thead><Tr><Th>A</Th></Tr></Thead><Tbody decoration="zebra"><Tr><Td>1</Td></Tr></Tbody></Table.Root>',
    },
    {
      when: 'root as value',
      imports: 'Table',
      code: '<p.C as={Table.Root} />',
    },
    {
      when: 'caption child',
      imports: 'Table, Caption',
      code: '<Table.Root caption="Users"><Caption>U</Caption></Table.Root>',
    },
    {
      when: 'trigger in form',
      imports: 'Table, TableParts',
      code: '<form><Table.Root caption="U"><Table.Trigger>Go</Table.Trigger></Table.Root></form>',
    },
  ],
  Tabs: [
    {
      when: 'whole tabs',
      imports: 'Tabs',
      code: '<Tabs.Root><Tabs.List><Tabs.Tab value="a">A</Tabs.Tab></Tabs.List><Tabs.Panel value="a">Hi</Tabs.Panel></Tabs.Root>',
    },
    {
      when: 'own indicator',
      imports: 'Tabs',
      code: '<Tabs.Root><Tabs.List><Tabs.Tab value="a">A</Tabs.Tab><Tabs.Indicator /></Tabs.List></Tabs.Root>',
    },
    {
      when: 'indicator in condition',
      imports: 'Tabs',
      code: '<Tabs.Root><Tabs.List>{p.a && <Tabs.Indicator />}<Tabs.Tab value="a">A</Tabs.Tab></Tabs.List></Tabs.Root>',
    },
  ],
  Tag: [
    { when: 'filled', imports: 'Tag', code: '<Tag palette="info">A</Tag>' },
    {
      when: 'closable page',
      imports: 'Tag',
      code: '<Tag palette="page" onClick={p.x}>A</Tag>',
    },
    {
      when: 'closable info',
      imports: 'Tag',
      code: '<Tag palette="info" onClick={p.x}>A</Tag>',
    },
    {
      when: 'closable shape',
      imports: 'Tag',
      code: '<Tag shape="square" onClick={p.x}>A</Tag>',
    },
    {
      when: 'closable dynamic',
      imports: 'Tag',
      code: '<Tag palette={p.pal} onClick={p.x}>A</Tag>',
    },
    {
      when: 'gradient',
      imports: 'Tag',
      code: '<Tag gradient="charon-light">A</Tag>',
    },
    {
      when: 'gradient filled',
      imports: 'Tag',
      code: '<Tag gradient="charon-light" usage="filled">A</Tag>',
    },
  ],
  Text: [
    { when: 'as h1', imports: 'Text', code: '<Text as="h1">A</Text>' },
    { when: 'dynamic as', imports: 'Text', code: '<Text as={p.as}>A</Text>' },
  ],
  Tooltip: [
    {
      when: 'trigger child',
      imports: 'Tooltip, TooltipTrigger',
      code: '<Tooltip content="T"><TooltipTrigger>Hover</TooltipTrigger></Tooltip>',
    },
    {
      when: 'positioning object',
      imports: 'Tooltip',
      code: '<Tooltip content="T" positioning={{ gutter: 4 }}><button>A</button></Tooltip>',
    },
    {
      when: 'trigger spread',
      imports: 'Tooltip, TooltipTrigger',
      code: '<Tooltip content="T"><TooltipTrigger {...p}>Hover</TooltipTrigger></Tooltip>',
    },
    {
      when: 'positioning variable',
      imports: 'Tooltip',
      code: '<Tooltip content="T" positioning={p.pos}><button>A</button></Tooltip>',
    },
  ],
}

/** Everything that isn't one component. */
export const APP_SAMPLES: Record<string, Sample[]> = {
  'Panda config': [
    {
      when: 'the v1 preset',
      file: 'panda.config.ts',
      code: `import { createCerberusConfig, createCerberusPreset } from '@cerberus/panda-preset'

export default createCerberusConfig({
  presets: [createCerberusPreset()],
  include: ['./node_modules/@cerberus/react/dist/panda.buildinfo.json', './src/**/*.tsx'],
})`,
    },
    {
      when: 'the preset with options',
      file: 'panda.config.ts',
      code: `import { createCerberusConfig, createCerberusPreset } from '@cerberus/panda-preset'

export default createCerberusConfig({
  presets: [createCerberusPreset({ sansFont: 'Inter, sans-serif' })],
  include: ['./src/**/*.tsx'],
})`,
    },
  ],
  'Panda plugins': [
    {
      when: 'cssgen:done returns CSS',
      file: 'plugins.ts',
      code: `export const plugin = {
  name: 'app-url',
  hooks: { 'cssgen:done': ({ content }) => content.replace('/a', '/b') },
}`,
    },
    {
      when: 'cssgen:done only reads it',
      file: 'plugins.ts',
      code: `export const plugin = {
  name: 'size',
  hooks: { 'cssgen:done': ({ content }) => console.log(content.length) },
}`,
    },
  ],
  'Color modes and themes': [
    {
      when: 'conditions',
      also: "import { Box } from 'styled-system/jsx'",
      code: "<Box _darkMode={{ shadow: 'none' }} _acheronTheme={{ rounded: 'md' }} />",
    },
    { when: 'a fixed mode', code: '<main data-color-mode="dark">Hi</main>' },
    {
      when: 'a computed mode',
      code: '<main data-color-mode={p.mode}>Hi</main>',
    },
    {
      when: 'a computed mode and class name',
      code: '<main className={p.cls} data-color-mode={p.mode}>Hi</main>',
    },
    {
      when: 'set from JavaScript',
      file: 'src/mode.ts',
      code: `export const setMode = (mode: string) => {
  document.documentElement.dataset.colorMode = mode
}`,
    },
    {
      when: 'a CSS selector',
      file: 'src/app.css',
      code: "[data-color-mode='dark'] .card { color: white; }",
    },
    {
      when: 'an HTML file',
      file: 'index.html',
      code: '<html data-color-mode="light"></html>',
    },
  ],
  'styled-system and fonts': [
    {
      when: "Panda's factory",
      also: "import { cerberus } from 'styled-system/jsx'",
      code: '<cerberus.div p="md" />',
    },
    {
      when: 'the factory, where styled is taken',
      also: "import { cerberus } from 'styled-system/jsx'\nimport styled from 'styled-components'",
      code: '<cerberus.div p="md" title={String(styled)} />',
    },
    {
      when: '.mjs paths',
      file: 'src/css.ts',
      code: "import { css } from '../styled-system/css/index.mjs'\nexport const box = css({ p: 'md' })",
    },
    {
      when: 'Turbopack aliases that leave out a folder',
      file: 'next.config.ts',
      code: "export default {\n  turbopack: {\n    resolveAlias: {\n      'styled-system/css': './styled-system/css/index.mjs',\n      'styled-system/jsx': './styled-system/jsx/index.mjs',\n    },\n  },\n}",
    },
    {
      when: 'd as display',
      also: "import { css } from 'styled-system/css'\nimport { Box } from 'styled-system/jsx'",
      code: "<Box d=\"flex\"><p className={css({ d: { base: 'none', md: 'block' } })}>Hi</p></Box>",
    },
    {
      when: 'd on a path, and on an unknown component',
      also: "import { styled } from 'styled-system/jsx'\nimport { Card } from './card'",
      code: '<Card d="flex"><styled.path d="none" /></Card>',
    },
    {
      when: 'a removed type',
      file: 'src/types.ts',
      code: "import type { CssProperties } from 'styled-system/types'\nexport type Color = CssProperties['color']",
    },
    {
      when: 'font variables',
      code: "<p style={{ fontFamily: 'var(--font-poppins)' }}>Hi</p>",
    },
  ],
}
