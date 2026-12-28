# Panda Preset - Oceanus Theme

This is the official [Panda-CSS](https://panda-css.com/) preset for the Oceanus
theme compatible with the Cerberus design system.

## Installation

```bash
npx jsr add @cerberus/preset-oceanus-theme
```

## Usage

```typescript
// panda.config.ts
import { createCerberusConfig } from '@cerberus/panda-preset'
import { presetOceanusTheme } from '@cerberus/preset-oceanus-theme'

export default createCerberusConfig({
  designSystem: '@cerberus-design/react',
  presets: [presetOceanusTheme],

  include: ['./src/**/*.{ts,tsx,js,jsx}'],
  exclude: [],
})
```

Then switch to the theme with `data-panda-theme="oceanus"` on any element.

## Features

- [Conditions](https://github.com/omnifed/cerberus/blob/main/packages/panda-preset/src/conditions.ts)
- [Semantic Tokens](https://github.com/omnifed/cerberus/tree/main/packages/preset-oceanus-theme/src/theme)

---

_Copyright (c) 2024 Digital University, All Rights Reserved_
