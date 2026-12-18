import { cx } from 'styled-system/css'

export function RootLayout({ children, mode }: { children: React.ReactNode; mode: string }) {
  return (
    <html lang="en" data-panda-theme="cerberus" className="light">
      <body className="app dark">
        <main className={mode}>{children}</main>
        <aside className={cx('dark', 'a')} />
      </body>
    </html>
  )
}

export function setMode(mode: string) {
  // TODO(cerberus-v2): This string names data-color-mode, which v2 doesn't set. Use the light, dark or system class. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-string]
  document.documentElement.setAttribute('data-color-mode', mode)
}
