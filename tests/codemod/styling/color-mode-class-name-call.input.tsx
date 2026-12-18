// data-color-mode next to a computed className: the mode joins className
// through cx, which this file already imports
import { css, cx } from 'styled-system/css'
import { vstack } from 'styled-system/patterns'

const styles = css({ p: 4 })

export function Layout({ dark, className, children }: Props) {
  return (
    <html
      lang="en"
      data-color-mode="light"
      className={cx(fonts.body, css({ h: 'full' }))}
    >
      <body className={css({ bg: 'page.surface.100' })} data-color-mode="dark">
        <nav data-color-mode="dark" className={vstack({ gap: 2 })} />
        <section className={styles} data-color-mode="dark" />
        <aside className="panel" data-color-mode={dark ? 'dark' : undefined} />
        <article
          className={css({ display: 'flex' })}
          data-color-mode={dark ? 'dark' : undefined}
        />
        <div className={'card'} data-color-mode="light" />
        <div class={`card ${className}`} data-color-mode={'system'} />
        {children}
      </body>
    </html>
  )
}

// A spread can set className too: under the mode, or over it
export function Panel(props: Props) {
  return (
    <>
      <div className={css({ p: 2 })} {...props} data-color-mode="dark" />
      <div {...props} data-color-mode="dark" />
      <div {...props} className={css({ p: 2 })} data-color-mode="dark" />
      <div className={css({ p: 2 })} data-color-mode />
    </>
  )
}

// A local cx isn't Panda's: the mode needs Panda's, under another name
export function Local() {
  const cx = (...names: string[]) => names.join('-')
  return <div className={cx('a', 'b')} data-color-mode="dark" />
}
