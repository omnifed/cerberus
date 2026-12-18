// Canary run 3: an app's ThemeManager set the mode through the DOM dataset.
// `dataset.colorMode` is `data-color-mode`, but no string names it.
export function setMode(mode: 'light' | 'dark') {
  document.documentElement.dataset.colorMode = mode
}

export function clearMode(el: HTMLElement) {
  delete el.dataset['colorMode']
}

export const readMode = () => document.documentElement.dataset.colorMode

// Other dataset keys are untouched
export const theme = () => document.documentElement.dataset.pandaTheme
