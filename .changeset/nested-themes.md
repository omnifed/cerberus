---
'@cerberus/panda-preset': patch
'@cerberus-design/react': patch
---

Fix nested themes so the nearest `<Theme>` always wins (#2973). `<Theme mode="dark">` could render light on a light page, and a section in one theme could mix its colors with the page theme's. This now works for every theme and for `light`, `dark` and `system`, however deep you nest them.

- **Browsers:** color modes now use CSS `@scope`, which needs Chrome or Edge 118, Safari 17.4 or Firefox 146. In an older browser the `light` and `dark` classes do nothing, and the page follows the operating system.
- `_dark`, `_light` and `_system` styles follow the nearest mode. They also apply on the element that sets the mode, such as `asChild` content, so a `_dark` style written on `<html class="dark">` now applies. It did nothing before.
- These styles are one class less specific. They still win over base styles and lose to states such as `_hover`, as before. In `globalCss`, a `_dark` style on an element selector now loses to a class selector.
- `<Theme theme="cerberus">` works inside another theme without `staticCss: { themes: ['cerberus'] }`. That saves about 77 KB of CSS (4 KB gzipped), unless you set `data-panda-theme="cerberus"` by hand without a mode class.
- A nested Cerberus section sets every Cerberus token again, so an override of a token's CSS variable on `:root` doesn't reach inside it.
