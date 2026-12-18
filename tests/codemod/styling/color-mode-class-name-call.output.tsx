// data-color-mode next to a computed className: the mode joins className
// through cx, which this file already imports
import { css, cx, cx as pandaCx } from 'styled-system/css'
import { vstack } from 'styled-system/patterns'

const styles = css({ p: 4 })

export function Layout({ dark, className, children }: Props) {
  return (
    <html lang="en" className={cx('light', fonts.body, css({ h: 'full' }))}>
      <body className={cx('dark', css({ bg: 'page.surface.100' }))}>
        <nav className={cx('dark', vstack({ gap: 2 }))} />
        <section className={cx('dark', styles)} />
        <aside className={cx(dark ? 'dark' : undefined, 'panel')} />
        <article className={cx(dark ? 'dark' : undefined, css({ display: 'flex' }))} />
        <div className="card light" />
        <div class={cx('system', `card ${className}`)} />
        {children}
      </body>
    </html>
  )
}

// A spread can set className too: under the mode, or over it
export function Panel(props: Props) {
  return (
    <>
      {/* TODO(cerberus-v2): data-color-mode is a class in v2, and a spread on this element can set className too. Add the mode (light, dark or system) to the className that renders. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-class-name] */}
      <div className={css({ p: 2 })} {...props} data-color-mode="dark" />
      {/* TODO(cerberus-v2): data-color-mode is a class in v2, and a spread on this element can set className too. Add the mode (light, dark or system) to the className that renders. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-class-name] */}
      <div {...props} data-color-mode="dark" />
      <div {...props} className={cx('dark', css({ p: 2 }))} />
      {/* TODO(cerberus-v2): data-color-mode is a class in v2. Add the mode (light, dark or system) to className. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-class-name] */}
      <div className={css({ p: 2 })} data-color-mode />
    </>
  )
}

// A local cx isn't Panda's: the mode needs Panda's, under another name
export function Local() {
  const cx = (...names: string[]) => names.join('-')
  return <div className={pandaCx('dark', cx('a', 'b'))} />
}
