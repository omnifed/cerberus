import { Poppins, Recursive } from 'next/font/google'
import localFont from 'next/font/local'

const poppins = Poppins({ subsets: ['latin'], weight: ['400'], variable: '--font-body' })
const recursive = Recursive({ subsets: ['latin'], variable: "--font-mono" })
const display = localFont({ src: './display.woff2', variable: '--font-poppins-display' })

export const fonts = `${poppins.variable} ${recursive.variable}`
export const style = { fontFamily: 'var(--font-body), sans-serif', '--font-mono': 'Recursive' }
export const css = `
  font-family: var(--font-mono, monospace);
  ${display.variable}
`
export const Text = () => <p style={{ fontFamily: 'var(--font-body)' }}>Hi</p>
