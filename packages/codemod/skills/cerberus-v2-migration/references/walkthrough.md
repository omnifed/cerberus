# Walk the person through what's left

The codemod and you did everything that has one right answer. What's left needs a person: the Asks, anything you
couldn't run, and the visual checks. Walk them through it **one item at a time**, written so a developer in their
first month could resolve it on their own.

## The order

1. **Blockers first**: an install you couldn't run, a registry or auth error, an org policy. Nothing else works until
   these are settled.
2. **The Asks**: the flag Asks, then the changed-behavior Asks; within each, most sites first, then by rule id. One
   card per rule (all its sites share one answer), unless the options mean different things at different sites (a
   demo grid and a reusable wrapper): then one card per kind of site.
3. **The visual checks**, one card per page or component, at the very end, after the verify step.

Before the first card, say how many choices there are, and roughly how many things to look at after ("4 choices
now, then about 20 pages to look at once the checks pass"): the visual-check count is an estimate until Step 8.

## How to ask

- One card, then wait. Don't send the next card until they answer.
- If your harness has a question tool (Claude Code's `AskUserQuestion`, a choice UI), put the card in the message
  and the options in the tool: 2 to 4 options, your recommendation first and marked "(Recommended)". Otherwise end the
  card with the numbered options and "Reply with a number, or tell me what you'd like instead."
- Every Ask card has a **Skip for now** option: the TODO stays word for word and goes on the final list. An item
  with no TODO (a changed-behavior Ask) keeps v2's behavior on Skip: say so in the option, and list it as a visual
  check with `file:line`.
- After each answer: apply it to every site, say what you changed in one line (`Changed 10 tags in 4 files to
  outlined.`), and type-check if the change could break types. Then the next card.
- "You decide" means take your recommendation.

## The card

```text
[2 of 5] Closable tags can't be blue (info) any more
Where: src/features/filters/FilterChips.tsx:41 (and 2 more like it)

What changed
  In v1 a tag with a close button could use any color. In v2, a closable
  tag is gray-blue (secondaryAction), neutral (page) or red (danger).

Before (v1)                        After (v2, recommended)
  ╭──────────────╮                   ╭──────────────╮
  │ ░ Draft    ✕ │  info blue        │ ▒ Draft    ✕ │  secondaryAction
  ╰──────────────╯                   ╰──────────────╯
Sketch: not the real UI. Check it in the app.

Your options
  1. secondaryAction (Recommended): the closest v2 color for a closable tag.
  2. page: a quieter, neutral tag.
  3. Drop the close button and keep the blue: the tag can't be removed by clicking it.
  4. Skip for now.

How to check it: open the Filters panel and add a filter.
```

Every card has, in this order:

- **[n of total] Title.** What changed, in plain words, not a rule id. Under 70 characters.
- **Where:** `file:line` of every site when there are 3 or fewer, else the first and "(and N more like it)". Name
  the page or feature too when the code tells you (a route file, a component name).
- **What changed:** two or three short sentences. What v1 did, what v2 does, and why it matters here. Explain any
  term an intern may not know the first time you use it (`a palette: the tag's color set`). No guide jargon
  (`slot recipe`, `compound variant`) unless you explain it.
- **Before / After:** a sketch (below) when the change is visible. When it isn't (a type, a config option), say
  "Nothing changes on screen." and show the code before and after instead, three lines at most each.
- **Your options:** what each one looks like and what it costs, your recommendation first. Use the person's real
  names: their label text, their component, their page. Recommend from the context, not only the default in
  rules.md: don't recommend a value that makes the site look like the thing next to it (two identical tags side by
  side), and on a demo, story or docs page, prefer the option that keeps it showing what its name says.
- **How to check it:** where to look in the running app, and what right looks like.

## Sketches

A sketch shows the **one thing that changes**, not the page. Draw it from the person's own code: their label text,
their icon (as a word or a symbol), their order of parts.

- Before and after, side by side, each at most 28 columns wide and 8 rows tall (`←` notes don't count). When it
  doesn't fit, stack them (Before above After), up to 40 columns wide.
- Box drawing: `╭─╮ │ ╰─╯` for rounded, `┌─┐ └─┘` for square. A thick or colored border: `┏━┓ ┃ ┗━┛`.
- Fills: `▓` strong fill, `▒` medium, `░` light, a space for none. Name the color next to the box
  (`info blue`), since the sketch has none.
- Icons as one character: `✕` close, `▾` chevron, `✓` check, `*` required, `⚠` warning, `ⓘ` info.
- Size changes: draw them to scale where you can (a bigger chevron is `▼`, a smaller one `▾`), and write the
  sizes (`24px → 16px`).
- Mark the change with `←` and two or three words.
- **Always** put this line right under the sketch, exactly: `Sketch: not the real UI. Check it in the app.`
- Put the card in a `text` code block so the sketch lines up.

## Sketches for the common Asks

Start from these and put the person's text in.

### `tag-gradient-usage`: filled gradient tags

```text
Before (v1)                    After: outlined (Recommended)
  ╭──────────────╮               ┏━━━━━━━━━━━━━━┓
  │▓▓▓▓ New ▓▓▓▓▓│ gradient      ┃     New      ┃ ← gradient border,
  ╰──────────────╯ fill          ┗━━━━━━━━━━━━━━┛   plain inside
                               Or: filled, one color
                                 ╭──────────────╮
                                 │▓▓▓▓ New ▓▓▓▓▓│ info blue, no gradient
                                 ╰──────────────╯
Sketch: not the real UI. Check it in the app.
```

### `tag-closable-palette` (`info`, `success`, `warning`)

Use the card above. For `warning`, offer `danger` (red) as an option: it keeps the "pay attention" look.

### Field `(required)` (changed behavior)

```text
Before (v1)                    After (v2 default)
  Email (required)               Email *          ← a star instead
  ┌──────────────────┐           ┌──────────────────┐
  │                  │           │                  │
  └──────────────────┘           └──────────────────┘
Sketch: not the real UI. Check it in the app.
```

Recommend keeping v1's "(required)" with a `<Field.RequiredIndicator>(required)</Field.RequiredIndicator>` child.
Mention that tests that look for "(required)" depend on the answer.

### Accordion `size="sm"` chevron (changed behavior)

```text
Before (v1)                    After (v2, recommended)
  Billing               ▼        Billing                ▾  ← 24px → 16px
  ───────────────────────        ───────────────────────
  Shipping              ▼        Shipping               ▾
Sketch: not the real UI. Check it in the app.
```

### `field-part-child` where v1's layout can't be kept

```text
Before (v1)                    After (v2)
  ┌──────────────────┐           Email            ← the label moves
  │                  │           ┌──────────────────┐   above the input
  └──────────────────┘           │                  │
  Email                          └──────────────────┘
  We never share it.             We never share it.
Sketch: not the real UI. Check it in the app.
```

### `admonition-part-child`

```text
Before (v1)                    After (v2)
  ┃ ⓘ  Body text that          ┃ ⓘ  Heading           ← the heading
  ┃    starts here.            ┃    Body text that       moves above
  ┃    Heading                 ┃    starts here.         the body
Sketch: not the real UI. Check it in the app.
```

### `variant-root-conflict`

Show the two values and which part each one styled in v1, with a sketch of each option. Recommend the one that
styles the part people see most (usually the root's).

### `factory-config-kept`, `factory-type-removed`, `preset-options`, `v1-object-unknown`, `avatar-context-removed`

Nothing changes on screen: show the code before and after, and say what each option means for the team (a rename
across N files; a config option that stays; a hook that moves).

### Anything else

Read the guide section in the flag's `url` for the v1 and v2 code, and draw the difference the same way. If you
can't tell what it looks like, don't invent a sketch: say "I can't sketch this one: here's the code" and show it.

## Visual checks

After the verify step, walk through the visual checks the same way, one card per page or component:

```text
[Look 3 of 12] Button page: Shapes demo
Where: src/app/buttons/page.tsx, examples/button/shapes.demo.tsx:12

What should look different
  One or two sentences, then a Before / After sketch with the caption.

What should look the same
  What must not have moved: colors, sizes, spacing, text.

How to check it: where to click or scroll, and what right looks like.

  1. Looks right
  2. Looks wrong: tell me what you see
  3. Check later (I'll list it)
```

"Looks wrong" means you fix it: compare with the v1 code at the checkpoint, keep v1's render, and show the new
result the same way.

## When the walk-through is done

End with the short hand-off (SKILL.md, last step): what you did, what was skipped (each with `file:line` and the
TODO still in the code), and the re-run result. No new questions at that point.
