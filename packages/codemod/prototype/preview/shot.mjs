import fs from 'node:fs'
// Minimal truecolor ANSI → HTML (fg/bg 24-bit, bold, underline, resets)
export function toHtml(ansi) {
  let st = { fg: null, bg: null, b: false, u: false },
    out = ''
  const esc = (s) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const parts = ansi.split(
    new RegExp(`${String.fromCharCode(27)}\\[([0-9;]*)m`),
  )
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 1) {
      const p = parts[i] === '' ? [0] : parts[i].split(';').map(Number)
      for (let j = 0; j < p.length; j++) {
        const n = p[j]
        if (n === 0) st = { fg: null, bg: null, b: false, u: false }
        else if (n === 1) st.b = true
        else if (n === 22) st.b = false
        else if (n === 4) st.u = true
        else if (n === 24) st.u = false
        else if (n === 39) st.fg = null
        else if (n === 49) st.bg = null
        else if ((n === 38 || n === 48) && p[j + 1] === 2) {
          const col = `rgb(${p[j + 2]},${p[j + 3]},${p[j + 4]})`
          if (n === 38) st.fg = col
          else st.bg = col
          j += 4
        }
      }
      continue
    }
    if (!parts[i]) continue
    const css = [
      st.fg && `color:${st.fg}`,
      st.bg && `background:${st.bg}`,
      st.b && 'font-weight:700',
      st.u && 'text-decoration:underline',
    ]
      .filter(Boolean)
      .join(';')
    // Block glyphs drawn as cells, the way a terminal fills them
    for (const seg of parts[i].split(/([▀▄█\u2800-\u28ff])/u)) {
      if (!seg) continue
      const cp = seg.codePointAt(0)
      if (seg.length === 1 && cp >= 0x2800 && cp <= 0x28ff) {
        // Braille drawn the way modern terminals do: 2×4 dots filling the cell
        const b = cp - 0x2800,
          fg = st.fg ?? '#f4f3f2'
        const pos = [
          [0, 0, 0x01],
          [0, 1, 0x02],
          [0, 2, 0x04],
          [1, 0, 0x08],
          [1, 1, 0x10],
          [1, 2, 0x20],
          [0, 3, 0x40],
          [1, 3, 0x80],
        ]
        const dots = pos
          .filter(([, , m]) => b & m)
          .map(
            ([x, y]) =>
              `<circle cx="${2.1 + x * 4.2}" cy="${2.1 + y * 4.25}" r="1.35"/>`,
          )
          .join('')
        out += `<span class="px"><svg width="100%" height="17" viewBox="0 0 8.4 17" fill="${fg}">${dots}</svg></span>`
        continue
      }
      if ('▀▄█'.includes(seg) && seg.length === 1) {
        const fg = st.fg ?? '#e7e5eb',
          bg = st.bg ?? 'transparent'
        const g =
          seg === '█'
            ? fg
            : seg === '▀'
              ? `linear-gradient(${fg} 50%, ${bg} 50%)`
              : `linear-gradient(${bg} 50%, ${fg} 50%)`
        out += `<span class="px" style="background:${g}"> </span>`
      } else out += css ? `<span style="${css}">${esc(seg)}</span>` : esc(seg)
    }
  }
  return out
}
if (import.meta.url === `file://${process.argv[1]}`)
  for (const f of process.argv.slice(2)) {
    const html = toHtml(fs.readFileSync(`${f}.ansi`, 'utf8'))
    fs.writeFileSync(
      `${f}.html`,
      `<!DOCTYPE html><meta charset="utf-8"><style>
  body{margin:0;background:#0e0d0c}
  .term{margin:24px;border-radius:12px;background:#0e0d0c;box-shadow:0 0 0 1px #373431,0 20px 60px #0008;overflow:hidden;display:inline-block}
  .bar{height:28px;background:#1b1a19;display:flex;gap:8px;align-items:center;padding:0 12px}
  .bar i{width:12px;height:12px;border-radius:50%;display:block}
  pre{margin:0;padding:16px 20px 20px;font:14px/17px Menlo,monospace;color:#f4f3f2}
  pre span{display:inline-block;height:17px;vertical-align:top}
  pre .px{width:1ch} pre .px svg{display:block}
  </style><div class="term"><div class="bar"><i style="background:#fc5e57"></i><i style="background:#f4da49"></i><i style="background:#41c16e"></i></div><pre>${html}</pre></div>`,
    )
  }
