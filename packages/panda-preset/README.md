# Panda Preset

This is the official [Panda-CSS](https://panda-css.com/) preset for the Cerberus design system.

## Installation

```bash
npx jsr add @cerberus/panda-preset
```

## Usage

```typescript
// panda.config.ts
import { createCerberusConfig } from '@cerberus/panda-preset'

export default createCerberusConfig({
  designSystem: '@cerberus-design/react',

  include: ['./src/**/*.{ts,tsx,js,jsx}'],
  exclude: [],
})
```

`designSystem` brings the theme, recipes and tokens from `@cerberus-design/react`.
Use `'@cerberus-design/data-grid'` instead if you have the Data Grid. Your own
`staticCss.css` and theme presets are added to it.

## Features

- [Conditions](https://github.com/omnifed/cerberus/blob/main/packages/panda-preset/src/conditions.ts)
- [Utilities](https://github.com/omnifed/cerberus/blob/main/packages/panda-preset/src/utilities/index.ts)
- [Patterns](https://github.com/omnifed/cerberus/blob/main/packages/panda-preset/src/patterns.ts)
- [Global CSS](https://github.com/omnifed/cerberus/blob/main/packages/panda-preset/src/globalCss.ts)
- [Key-frames](https://github.com/omnifed/cerberus/blob/main/packages/panda-preset/src/theme/keyframes.ts)
- [Text Styles](https://github.com/omnifed/cerberus/blob/main/packages/panda-preset/src/theme/textStyles.ts)
- [Tokens](https://github.com/omnifed/cerberus/blob/main/packages/panda-preset/src/theme/tokens.ts)
- [Semantic Tokens](https://github.com/omnifed/cerberus/tree/main/packages/preset-cerberus-theme/src/theme)
- [Recipes](https://github.com/omnifed/cerberus/blob/main/packages/panda-preset/src/recipes/index.ts)

## NextJS Font Features

If you use NextJS, we recommend the font and settings mentioned below. Unfortunately, NextJS enforces a rule of `Font loader values must be explicitly written literals.` which means you cannot use a variable to define the font settings or else we would also provide that. :sob:

```typescript
const poppins = Poppins({
  display: 'swap',
  subsets: ['latin'],
  weight: ['400', '600', '700'],
})
```

---

_Copyright (c) 2024 Digital University, All Rights Reserved_
