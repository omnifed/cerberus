// node capture2.mjs <name> : reads <name>.frames (\f separated ANSI), writes <name>-p<N>.html pages
import fs from 'node:fs'
import { toHtml } from './shot.mjs'
const name = process.argv[2],
  per = +(process.argv[3] ?? 8)
const frames = fs.readFileSync(`${name}.frames`, 'utf8').split('\f')
const rows = Math.max(...frames.map((f) => f.split('\n').length))
const LH = 17,
  PADY = 14,
  H = rows * LH + PADY * 2,
  W = 1024
const pages = Math.ceil(frames.length / per)
for (let p = 0; p < pages; p++) {
  const body = frames
    .slice(p * per, p * per + per)
    .map((a) => `<div class="f"><pre>${toHtml(a)}</pre></div>`)
    .join('')
  fs.writeFileSync(
    `${name}-p${p}.html`,
    `<!DOCTYPE html><meta charset="utf-8"><style>
body{margin:0;background:#0e0d0c} .f{height:${H}px;width:${W}px;overflow:hidden;box-sizing:border-box;padding:${PADY}px 0}
pre{margin:0;font:14px/${LH}px Menlo,monospace;color:#f4f3f2} pre span{display:inline-block;height:${LH}px;vertical-align:top} pre .px{width:1ch} pre .px svg{display:block}
</style>${body}`,
  )
}
console.log(JSON.stringify({ count: frames.length, pages, H, W, per }))
