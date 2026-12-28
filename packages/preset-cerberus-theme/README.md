# Panda Preset - Cerberus Theme

This is the official [Panda-CSS](https://panda-css.com/) preset for the Cerberus
theme compatible with the Cerberus design system.

## Installation

```bash
npx jsr add @cerberus/preset-cerberus-theme
```

## Usage

`@cerberus-design/react` already includes this theme, so you don't need to add the
preset:

```typescript
// panda.config.ts
import { createCerberusConfig } from '@cerberus/panda-preset'

export default createCerberusConfig({
  designSystem: '@cerberus-design/react',

  include: ['./src/**/*.{ts,tsx,js,jsx}'],
  exclude: [],
})
```

## Features

- [Conditions](https://github.com/omnifed/cerberus/blob/main/packages/panda-preset/src/conditions.ts)
- [Semantic Tokens](https://github.com/omnifed/cerberus/tree/main/packages/preset-cerberus-theme/src/theme)

---

_Copyright (c) 2024 Digital University, All Rights Reserved_
