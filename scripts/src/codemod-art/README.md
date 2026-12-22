# Codemod art

Dev-only tools for the art in `@cerberus-design/codemod`'s interactive mode
([#2896](https://github.com/omnifed/cerberus/issues/2896)). They are not part
of the published package and add nothing to any `package.json`: the font
files and `@resvg/resvg-js` stay outside the repo.

| File          | What                                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------- |
| `wordmark.ts` | Bakes the 3D dot wordmark into `packages/codemod/src/tui/art/wordmark.ts` from a font file              |
| `record.ts`   | Records the real app (`main` on the `v1.9.0` `docs/examples`, in a fake terminal) as PNG frames or GIFs |
| `frames.ts`   | Draws a captured 24-bit ANSI frame as a PNG: braille as round dots, box drawing as joined lines         |
| `resvg.ts`    | Loads `@resvg/resvg-js` from `CODEMOD_ART_DEPS`                                                         |

## Setup

```sh
# resvg, outside the workspace
mkdir -p "$TMPDIR/codemod-art" && cd "$TMPDIR/codemod-art"
echo '{"private":true}' > package.json && npm i @resvg/resvg-js
export CODEMOD_ART_DEPS="$TMPDIR/codemod-art"

# For record.ts: a monospace font for the text, regular then bold. It needs
# ★ ◆ ↵ too: the GIFs in the docs use Menlo, split out of Menlo.ttc
export CODEMOD_ART_MONO="/path/to/Mono-Regular.ttf,/path/to/Mono-Bold.ttf"
```

`record.ts` also needs the `v1.9.0` tag (`git fetch origin tag v1.9.0`) and
ImageMagick (`magick`) for GIFs.

## The wordmark

The wordmark is "CERBERUS" in **Unbounded Black** (SIL OFL 1.1), 4 rows, depth
5, tracking 0.02em: 78 × 6 cells, so it fits an 80-column window. Unbounded is
a variable font on [google/fonts](https://github.com/google/fonts/tree/main/ofl/unbounded);
make a static Black instance with fontTools first:

```sh
fonttools varLib.instancer 'Unbounded[wght].ttf' wght=900 -o Unbounded-Black.ttf
bun scripts/src/codemod-art/wordmark.ts Unbounded-Black.ttf --name "Unbounded Black" --tracking 0.02
```

Then update the frame snapshot (`cd tests && bun test codemod/tui/art.test.ts
--update-snapshots`) and look at the splash before committing.

Until December 2026 it was Poppins ExtraBold, which this script still
reproduces byte for byte: `wordmark.ts Poppins-ExtraBold.ttf --cap 0.7`.

## Recordings

```sh
bun scripts/src/codemod-art/record.ts gif select --out docs/public/images/codemod/select.gif
bun scripts/src/codemod-art/record.ts gif run --out docs/public/images/codemod/run.gif
bun scripts/src/codemod-art/record.ts gif summary --out docs/public/images/codemod/summary.gif

# Stills of the select screen at given times (ms), at a window height
bun scripts/src/codemod-art/record.ts shots --rows 50 --at 1150,6000 --out "$TMPDIR/shots"

# Try another baked wordmark without touching the package
bun scripts/src/codemod-art/wordmark.ts Other.ttf --out "$TMPDIR/other.ts"
bun scripts/src/codemod-art/record.ts shots --wordmark "$TMPDIR/other.ts" --out "$TMPDIR/shots"
```

The window is 120 × 70 by default (`--cols`, `--rows`), the seed 7. The app's
clock follows real time, so the scan and the run take as long as they would in
a terminal.
