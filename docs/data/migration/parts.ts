import type { Who } from './steps'

/** The two ways to finish a migration after the codemod's rewrite. */
export const WAYS_TO_FINISH = [
  {
    title: 'Claude Code finishes',
    tag: 'Recommended',
    recommended: true,
    steps: [
      'The codemod adds a migration skill and opens Claude Code.',
      'Claude makes the edits that are left.',
      'You choose how things look. The codemod runs the final checks.',
    ],
  },
  {
    title: 'You finish',
    tag: 'No AI',
    recommended: false,
    steps: [
      'The codemod shows what’s left, one card at a time.',
      'You apply its fix, or open the file and write your own.',
      'You choose how things look. The codemod runs the final checks.',
    ],
  },
]

/** What a TODO needs, by the `agent` label of its rule. */
export const DECIDES: Record<
  'fix' | 'check' | 'ask',
  { label: string; who: Who }
> = {
  fix: { label: 'One right fix', who: 'codemod' },
  check: { label: 'Fix it, then look', who: 'both' },
  ask: { label: 'Your choice', who: 'you' },
}

/** The captions of the small before and after drawings. */
export const DIAGRAMS = {
  root: {
    before: {
      label: 'Inside its root',
      caption: 'The part finds its root, so it renders.',
    },
    after: {
      label: 'Outside its root',
      caption: 'The part has no root, so the page throws.',
    },
  },
  override: {
    before: {
      label: 'v1',
      caption: 'The trigger is content inside the popover.',
    },
    after: {
      label: 'v2',
      caption: 'The trigger is the button that opens the popover.',
    },
  },
  size: {
    before: {
      label: 'v1',
      caption: 'size="sm" picks the small checkbox.',
    },
    after: {
      label: 'v2',
      caption: 'size="sm" sets the width and height of the box.',
    },
  },
  server: {
    before: {
      label: '2.0',
      caption:
        'Importing Cerberus in a Server Component threw, so each page needed a client wrapper.',
    },
    after: {
      label: '2.1',
      caption: 'The page imports Cerberus itself. No wrapper.',
    },
  },
  nested: {
    before: {
      label: '2.0',
      caption: 'A dark section on a light page could render light.',
    },
    after: {
      label: '2.1',
      caption: 'The nearest Theme wins, so the section is dark.',
    },
  },
}
