// Every way JS reaches data-color-mode through the dataset
export function sync(el: HTMLElement, mode: string) {
  // TODO(cerberus-v2): dataset.colorMode is the data-color-mode attribute, which v2 doesn't read. Set the light, dark or system class instead (classList). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-dataset]
  el.dataset[`colorMode`] = mode
  // TODO(cerberus-v2): dataset.colorMode is the data-color-mode attribute, which v2 doesn't read. Set the light, dark or system class instead (classList). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-dataset]
  el?.dataset?.colorMode
  // TODO(cerberus-v2): dataset.colorMode is the data-color-mode attribute, which v2 doesn't read. Set the light, dark or system class instead (classList). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-dataset]
  ;(el.dataset as DOMStringMap).colorMode = mode
  // TODO(cerberus-v2): dataset.colorMode is the data-color-mode attribute, which v2 doesn't read. Set the light, dark or system class instead (classList). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-dataset]
  Object.assign(el.dataset, { colorMode: mode })
  // TODO(cerberus-v2): dataset.colorMode is the data-color-mode attribute, which v2 doesn't read. Set the light, dark or system class instead (classList). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-dataset]
  Reflect.deleteProperty(el.dataset, 'colorMode')
  // TODO(cerberus-v2): dataset.colorMode is the data-color-mode attribute, which v2 doesn't read. Set the light, dark or system class instead (classList). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-dataset]
  if ('colorMode' in el.dataset) return
  // TODO(cerberus-v2): dataset.colorMode is the data-color-mode attribute, which v2 doesn't read. Set the light, dark or system class instead (classList). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-dataset]
  const { colorMode } = el.dataset
  const { dataset } = el
  // TODO(cerberus-v2): dataset.colorMode is the data-color-mode attribute, which v2 doesn't read. Set the light, dark or system class instead (classList). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-dataset]
  dataset.colorMode = mode
  const ds = document.body.dataset
  // TODO(cerberus-v2): dataset.colorMode is the data-color-mode attribute, which v2 doesn't read. Set the light, dark or system class instead (classList). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-dataset]
  ds.colorMode = colorMode
  // TODO(cerberus-v2): dataset.colorMode is the data-color-mode attribute, which v2 doesn't read. Set the light, dark or system class instead (classList). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-dataset]
  ;({ dataset: { colorMode: mode } } = el)
  // Named both ways on one line: one TODO
  // TODO(cerberus-v2): dataset.colorMode is the data-color-mode attribute, which v2 doesn't read. Set the light, dark or system class instead (classList). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-dataset]
  el.dataset.colorMode = el.getAttribute('data-color-mode') ?? mode
}

// The same names, not a dataset
export function other(ds: Record<string, string>, el: HTMLElement) {
  ds.colorMode = 'dark'
  el.dataset.pandaTheme = 'cerberus'
  Object.assign(el.dataset, { theme: 'cerberus' })
  const { colorMode } = settings
  return colorMode
}

// The attribute in CSS-in-JS
// TODO(cerberus-v2): This string names data-color-mode, which v2 doesn't set. Use the light, dark or system class. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-string]
export const dark = (mode: string) => `[data-color-mode=${mode}] &`
