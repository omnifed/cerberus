import { Poppins, Recursive } from 'next/font/google'
import localFont from 'next/font/local'

const poppins = Poppins({ subsets: ['latin'], weight: ['400'], variable: '--font-poppins' })
const recursive = Recursive({ subsets: ['latin'], variable: "--font-recursive" })
const display = localFont({ src: './display.woff2', variable: '--font-poppins-display' })

export const fonts = `${poppins.variable} ${recursive.variable}`
export const style = { fontFamily: 'var(--font-poppins), sans-serif', '--font-recursive': 'Recursive' }
export const css = `
  font-family: var(--font-recursive, monospace);
  ${display.variable}
`
export const Text = () => <p style={{ fontFamily: 'var(--font-poppins)' }}>Hi</p>
