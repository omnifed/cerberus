import { cerberus } from 'styled-system/jsx'

// A parameter named cerberus shadows the import: it keeps its name
export function render(cerberus: { div: string }) {
  return cerberus.div
}

export const Box = () => <cerberus.div />
