'use client'

import { useEffect } from 'react'

/** Opens the section a link points at, and every section around it. */
function reveal(hash: string) {
  if (hash.length < 2) return
  const target = document.getElementById(decodeURIComponent(hash.slice(1)))
  const closed: HTMLDetailsElement[] = []
  let node = target?.closest('details')
  while (node) {
    if (!node.open) closed.push(node)
    node = node.parentElement?.closest('details')
  }
  if (!target || !closed.length) return
  for (const details of closed) details.open = true
  target.scrollIntoView({ behavior: 'instant', block: 'start' })
}

/**
 * Browsers scroll to a link's target but leave a `details` it names closed.
 * Links to sections, from the page or from someone's TODO comment, open it.
 */
export function RevealTarget() {
  useEffect(() => {
    const onHash = () => reveal(window.location.hash)
    // The same link twice changes no hash
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return
      const link = event.target.closest('a')
      if (link?.hash && link.pathname === window.location.pathname) {
        reveal(link.hash)
      }
    }
    onHash()
    window.addEventListener('hashchange', onHash)
    document.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('hashchange', onHash)
      document.removeEventListener('click', onClick)
    }
  }, [])

  return null
}
