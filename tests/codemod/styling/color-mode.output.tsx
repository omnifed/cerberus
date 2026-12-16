export function RootLayout({ children, mode }: { children: React.ReactNode; mode: string }) {
  return (
    <html lang="en" data-panda-theme="cerberus" className="light">
      <body className="app dark">
        <main className={mode}>{children}</main>
        <aside className={cx('a')} data-color-mode="dark" />
      </body>
    </html>
  )
}

export function setMode(mode: string) {
  document.documentElement.setAttribute('data-color-mode', mode)
}
