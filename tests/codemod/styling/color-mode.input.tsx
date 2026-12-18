import { cx } from 'styled-system/css'

export function RootLayout({ children, mode }: { children: React.ReactNode; mode: string }) {
  return (
    <html lang="en" data-panda-theme="cerberus" data-color-mode="light">
      <body className="app" data-color-mode={'dark'}>
        <main data-color-mode={mode}>{children}</main>
        <aside className={cx('a')} data-color-mode="dark" />
      </body>
    </html>
  )
}

export function setMode(mode: string) {
  document.documentElement.setAttribute('data-color-mode', mode)
}
