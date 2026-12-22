/** `finish` on its own: how to go on, the same two cards as the summary. */
import { seg, type Line } from '../line'
import type { Frame } from '../model'
import { blank, header, indent, keys, pageOf, t } from '../widgets'
import { pathCards, sharedLine, type PathsModel } from './cards'
import { roomiest, wrap } from './chrome'

export function pathFrame(
  model: PathsModel & { target: string; app: string },
  frame: Frame,
): Line[] {
  const page = pageOf(frame.cols)
  return roomiest(
    (squeeze) => [
      [],
      header(page, { to: model.target, right: model.app }),
      ...blank(squeeze ? 1 : 2),
      indent(page, [seg('How do you want to finish?', t.a20, { bold: true })]),
      ...wrap(sharedLine(model), page.w).map((text) =>
        indent(page, [seg(text, t.muted)]),
      ),
      [],
      ...pathCards(page, model, frame.ms, 0, squeeze > 1),
      [],
      indent(
        page,
        keys([
          { key: 'enter', label: 'start', primary: true },
          { key: '←→', label: 'choose' },
          { key: 'g', label: 'guide' },
          { key: 'q', label: 'later' },
        ]),
      ),
    ],
    frame,
    3,
  )
}
