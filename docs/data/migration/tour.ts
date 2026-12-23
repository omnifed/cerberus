/**
 * The steps of a whole codemod run, for the tour on the codemod page. The
 * sample app's numbers and code come from a real run (`tour.json`).
 */
export interface TourStep {
  label: string
  title: string
  text: string
  /** One more fact, for people who want it and for agents. */
  note: string
}

export const TOUR_STEPS: TourStep[] = [
  {
    label: 'Check',
    title: 'It checks your app first',
    text: 'It looks at your git tree, your Cerberus version and your Panda config. Nothing is written yet.',
    note: 'It stops when the git tree has uncommitted changes, unless you pass `--force`. It warns, and goes on, when it can’t find Cerberus 1.9 or a git repository.',
  },
  {
    label: 'Pick',
    title: 'You see what will change',
    text: 'All four transforms are on. Turn one off, or press `D` to read the diff. `Enter` starts.',
    note: 'The arrow keys (or `j` and `k`) move and Space turns a transform on or off.',
  },
  {
    label: 'Rewrite',
    title: 'It rewrites your files',
    text: 'Every file is written at the end, or none is. What it can’t decide gets a TODO comment.',
    note: 'Ctrl+C stops the run before anything is written.',
  },
  {
    label: 'Hand over',
    title: 'It asks who should finish',
    text: 'Pick Claude Code or do it yourself. Both end with the same checks.',
    note: 'In plain mode, or to come back later, `finish` opens the same step.',
  },
  {
    label: 'Fix',
    title: 'It fixes what it can, then you',
    text: 'It upgrades your packages and applies each fix with one right answer. The rest comes to you, or to Claude.',
    note: '`enter` applies a suggested fix, `e` opens your editor, `s` skips and `u` goes back.',
  },
  {
    label: 'Choose',
    title: 'You choose how things look',
    text: 'Some v1 looks have no exact match in v2. Answer once, and it applies everywhere.',
    note: '`p` opens the same choice in your browser with the real styles. `l` lists the places it changes.',
  },
  {
    label: 'Verify',
    title: 'It checks the result',
    text: 'It runs your formatter, codegen, the type check and itself again. Your build is the one thing left.',
    note: 'This can take a few minutes in a large app. `l` lists what to look at by eye.',
  },
]
