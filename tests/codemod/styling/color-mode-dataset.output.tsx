// Canary run 3: an app's ThemeManager set the mode through the DOM dataset.
// `dataset.colorMode` is `data-color-mode`, but no string names it.
export function setMode(mode: 'light' | 'dark') {
  // TODO(cerberus-v2): dataset.colorMode is the data-color-mode attribute, which v2 doesn't read. Set the light, dark or system class instead (classList). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-dataset]
  document.documentElement.dataset.colorMode = mode
}

export function clearMode(el: HTMLElement) {
  // TODO(cerberus-v2): dataset.colorMode is the data-color-mode attribute, which v2 doesn't read. Set the light, dark or system class instead (classList). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-dataset]
  delete el.dataset['colorMode']
}

// TODO(cerberus-v2): dataset.colorMode is the data-color-mode attribute, which v2 doesn't read. Set the light, dark or system class instead (classList). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-dataset]
export const readMode = () => document.documentElement.dataset.colorMode

// Other dataset keys are untouched
export const theme = () => document.documentElement.dataset.pandaTheme
