# Panda Preset - Acheron Theme

This is the official [Panda-CSS](https://panda-css.com/) preset for the Acheron
theme compatible with the Cerberus design system.

## Installation

```bash
npx jsr add @cerberus/preset-acheron-theme
```

## Usage

```typescript
// panda.config.ts
import { createCerberusConfig } from '@cerberus/panda-preset'
import { presetAcheronTheme } from '@cerberus/preset-acheron-theme'

export default createCerberusConfig({
  designSystem: '@cerberus-design/react',
  presets: [presetAcheronTheme],

  include: ['./src/**/*.{ts,tsx,js,jsx}'],
  exclude: [],
})
```

Then switch to the theme with `data-panda-theme="acheron"` on any element.

## Features

- [Conditions](https://github.com/omnifed/cerberus/blob/main/packages/panda-preset/src/conditions.ts)
- [Semantic Tokens](https://github.com/omnifed/cerberus/tree/main/packages/preset-acheron-theme/src/theme)

---

_Copyright (c) 2024 Digital University, All Rights Reserved_
