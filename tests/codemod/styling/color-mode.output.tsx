export function RootLayout({ children, mode }: { children: React.ReactNode; mode: string }) {
  return (
    <html lang="en" data-panda-theme="cerberus" className="light">
      <body className="app dark">
        <main className={mode}>{children}</main>
        {/* TODO(cerberus-v2): data-color-mode is a class in v2. Add the mode (light, dark or system) to className. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-class-name] */}
        <aside className={cx('a')} data-color-mode="dark" />
      </body>
    </html>
  )
}

export function setMode(mode: string) {
  // TODO(cerberus-v2): This string names data-color-mode, which v2 doesn't set. Use the light, dark or system class. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-string]
  document.documentElement.setAttribute('data-color-mode', mode)
}
