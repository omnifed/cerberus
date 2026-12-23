import { createCerberusConfig } from '@cerberus/panda-preset'
import { presetAcheronTheme } from '@cerberus/preset-acheron-theme'
import { presetElysiumTheme } from '@cerberus/preset-elysium-theme'
import { presetOceanusTheme } from '@cerberus/preset-oceanus-theme'
import { globalCss } from './system/global-css'

const isProd = process.env.NODE_ENV === 'production'

export default createCerberusConfig({
  designSystem: '@cerberus-design/data-grid',

  presets: [presetAcheronTheme, presetElysiumTheme, presetOceanusTheme],

  include: ['./mdx-components.tsx', './**/*.{ts,tsx}'],
  exclude: ['./app/(llms)/*'],

  minify: isProd,
  optimize: {
    removeUnusedKeyframes: isProd,
    removeUnusedTokens: isProd,
    smartCompoundVariants: isProd,
    treeshakeDesignSystem: isProd,
  },

  globalCss,

  globalVars: {
    '--indent-offset': '0.5em',
    '--nav-height': '4.75rem',
    '--shiki-background': 'var(--cerberus-colors-page-surface-100)',
    '--shiki-foreground': 'var(--cerberus-colors-page-text-initial)',
    '--shiki-token-keyword':
      'var(--cerberus-colors-secondary-action-text-initial)',
    '--shiki-token-function': 'var(--cerberus-colors-info-text-initial)',
    '--shiki-token-string': 'var(--cerberus-colors-success-text-initial)',
    '--shiki-token-constant': 'var(--cerberus-colors-warning-text-initial)',
    '--shiki-token-string-expression':
      'var(--cerberus-colors-success-bg-active)',
    '--shiki-token-parameter': 'var(--cerberus-colors-page-text-initial)',
    '--shiki-token-punctuation': 'var(--cerberus-colors-page-text-100)',
    '--shiki-token-comment': 'var(--cerberus-colors-page-text-100)',
    '--shiki-token-link': 'var(--cerberus-colors-action-navigation-hover)',
  },

  theme: {
    extend: {
      keyframes: {
        // The hero's scroll cue: a line that keeps flowing downstream.
        cueFlow: {
          from: { transform: 'scaleY(0)', transformOrigin: 'top' },
          '50%': { transform: 'scaleY(1)', transformOrigin: 'top' },
          '50.01%': { transform: 'scaleY(1)', transformOrigin: 'bottom' },
          to: { transform: 'scaleY(0)', transformOrigin: 'bottom' },
        },
        // A Signals value that just changed.
        signalFlash: {
          from: {
            backgroundColor: 'token(colors.action.ghost.hover)',
            color: 'token(colors.page.text.initial)',
          },
          to: {
            backgroundColor: 'transparent',
            color: 'token(colors.page.text.200)',
          },
        },
        // A live indicator: something on the page is updating right now.
        livePulse: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.35' },
        },
        // A text caret while someone is typing a prompt.
        caretBlink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        // A comment pin landing on the canvas.
        pinDrop: {
          from: { opacity: '0', transform: 'translateY(-6px) scale(0.6)' },
          to: { opacity: '1', transform: 'none' },
        },
        // A row on the codemod tour's stage.
        tourArrive: {
          from: { opacity: '0', transform: 'translateY(6px)' },
        },
        // Work in progress in the hero's product window.
        stageSpin: {
          to: { transform: 'rotate(1turn)' },
        },
      },
      recipes: {
        button: {
          defaultVariants: {
            shape: 'squared',
          },
        },
      },
    },
  },

  staticCss: {
    // Cerberus is the base theme, so it needs its own scoped variant for the
    // home page's realms to render it inside another active theme.
    themes: ['cerberus'],
    css: [
      {
        properties: {
          layerStyle: ['*'],
          focusRing: ['*'],
        },
      },
    ],
  },
})
