# Codemod TUI prototype

The approved design for the interactive mode of `@cerberus-design/codemod`
([#2896](https://github.com/omnifed/cerberus/issues/2896)). This is a throwaway
prototype, not the package: it fakes the data and the run. Build the real TUI
inside `packages/codemod`, port the art modules, then delete this folder.

This folder is not a workspace package (`packages/*` only matches direct
children), so pnpm ignores it. Install its dependencies on their own:

```sh
bun install --cwd packages/codemod/prototype
bun packages/codemod/prototype/tui.tsx
```

Keys: `↑↓` move, `space` toggles a transform, `enter` runs, `q` quits. Use a
window at least 80 columns wide and 60 rows tall for the full splash.

## Files

| File                   | What                                                                                                                                                        |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tui.tsx`              | The three screens (select, run, summary), their entrance animations and the Ink app                                                                         |
| `art/rig.mjs`          | The three-headed logo as faceted polygons. `buildFacets({ snarl, shake })` poses the center head (0 is calm, 1 is a full snarl)                             |
| `art/dots.mjs`         | `renderLogo`: rasterizes the facets straight to braille dots (lit edges, ordered-dither interiors, 24-bit amber, solid eyes and fangs)                      |
| `art/splash.mjs`       | `splashFrame({ width, ms })`: composites the ember field, the logo and the rising wordmark for any point in time. Holds the timeline (`T`) and snarl timing |
| `art/wordmark.json`    | The 3D dot wordmark, baked so the runtime needs no font or SVG renderer                                                                                     |
| `art/wordmark.mjs`     | Regenerates `wordmark.json`: `node art/wordmark.mjs /path/to/Poppins-ExtraBold.ttf` (needs `@resvg/resvg-js`; Poppins is on google/fonts)                   |
| `preview/shot.mjs`     | Turns captured truecolor ANSI into HTML that draws braille as real dots, for screenshots                                                                    |
| `preview/capture2.mjs` | Splits `--frames` output into HTML pages for screenshotting frame by frame                                                                                  |

## Previews and GIFs

```sh
# One screen as HTML (open it, or screenshot it with headless Chrome)
FORCE_COLOR=3 bun tui.tsx --static select --cols=120 --rows=70 > select.ansi
node preview/shot.mjs select          # writes select.html

# Animation frames → pages → GIF
FORCE_COLOR=3 bun tui.tsx --frames=select:0:5600:70 --cols=120 --rows=70 > select.frames
node preview/capture2.mjs select 8    # select-p0.html, select-p1.html, …
# Screenshot each page at 1024 × (frame height × 8), slice with
# `magick page.png -crop 1024x<H> +repage`, then `magick -delay 7 -loop 0 … select.gif`
```

## Design rules the real TUI keeps

- Acheron dark tokens only: page `#0e0d0c`, text `#f4f3f2`, brand amber ramp
  `brand.10`–`brand.100`. Truecolor, stepping down to 256 and 16 colors.
- Sections you read (Preflight) are a label plus a dotted rule. Sections you act
  on (Transforms, Needs a decision, Next steps) are rounded panels with the
  title in the top edge. The panel border hangs 3 columns into the page margin
  so its title lines up with the section labels. The primary action panel gets
  the brighter border (`brand.70` vs `brand.90`).
- Full terminal width. Under about 60 rows, the splash drops the dog and keeps
  the rising wordmark and embers: Ink redraws everything each frame and
  flickers when output is taller than the window.
- Every animation is a pure function of time (`ms`), so frames can be captured
  and tested. No animation in plain mode (`--plain`, `CI`, `NO_COLOR`, no TTY).
- Timing: logo reveal 0–900ms, wordmark rise from 650ms (letters staggered over
  520ms, 780ms each), page build-in from 1900ms, first snarl at 3.3s, then every
  4–9s. The caret blinks 530ms on and 530ms off.
