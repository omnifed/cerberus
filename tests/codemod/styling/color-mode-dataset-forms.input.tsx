// Every way JS reaches data-color-mode through the dataset
export function sync(el: HTMLElement, mode: string) {
  el.dataset[`colorMode`] = mode
  el?.dataset?.colorMode
  ;(el.dataset as DOMStringMap).colorMode = mode
  Object.assign(el.dataset, { colorMode: mode })
  Reflect.deleteProperty(el.dataset, 'colorMode')
  if ('colorMode' in el.dataset) return
  const { colorMode } = el.dataset
  const { dataset } = el
  dataset.colorMode = mode
  const ds = document.body.dataset
  ds.colorMode = colorMode
  ;({ dataset: { colorMode: mode } } = el)
  // Named both ways on one line: one TODO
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
export const dark = (mode: string) => `[data-color-mode=${mode}] &`
