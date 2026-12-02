import { fileURLToPath } from 'node:url';

const here = (path) => fileURLToPath(new URL(path, import.meta.url)).replaceAll('\\', '/');
const channels = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;
const bare = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const size = (name) => [
  `var(--fs-${name})`,
  {
    lineHeight: `var(--lh-${name})`,
    letterSpacing: `var(--ls-${name})`,
    fontWeight: `var(--fw-${name})`,
  },
];

const colorNames = [
  'bg',
  'surface',
  'ink',
  'muted',
  'line',
  'line-strong',
  'ok',
  'warn',
  'crit',
  'info',
  'warn-chip',
  'on-warn-chip',
  'ok-text',
  'warn-text',
  'crit-text',
  'info-text',
  'marigold-text',
  'blue-text',
  'teal-text',
  'on-fill',
];

export default {
  content: [here('./index.html'), here('./src/**/*.{js,jsx}')],
  darkMode: ['selector', "[data-theme='dark']"],
  theme: {
    extend: {
      colors: {
        ...Object.fromEntries(colorNames.map((name) => [name, channels(name)])),
        accent: bare('accent'),
        'accent-text': bare('accent-text'),
        'on-accent': bare('on-accent'),
      },
      fontFamily: {
        display: ['var(--font-display)'],
        body: ['var(--font-body)'],
        mono: ['var(--font-mono)'],
      },
      fontSize: {
        'display-xl': size('display-xl'),
        'display-lg': size('display-lg'),
        h1: size('h1'),
        h2: size('h2'),
        h3: size('h3'),
        'body-lg': size('body-lg'),
        body: size('body'),
        'body-sm': size('body-sm'),
        caption: size('caption'),
        mono: size('mono'),
      },
      borderRadius: { ctl: '10px', card: '14px', pill: '999px' },
      boxShadow: {
        card: '0 1px 2px rgb(var(--color-shadow) / 0.06), 0 4px 16px rgb(var(--color-shadow) / 0.06)',
        pop: '0 8px 32px rgb(var(--color-shadow) / 0.18)',
      },
      maxWidth: { farmer: '480px', mitra: '1100px', landing: '1280px' },
      minHeight: { touch: '44px' },
      minWidth: { touch: '44px' },
      transitionDuration: { instant: '90ms', fast: '140ms', base: '240ms', slow: '420ms' },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.22, 1, 0.36, 1)',
        'in-out': 'cubic-bezier(0.65, 0, 0.35, 1)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'pop-in': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'none' },
        },
        'slide-right': { from: { transform: 'translateX(100%)' }, to: { transform: 'none' } },
        'slide-left': { from: { transform: 'translateX(-100%)' }, to: { transform: 'none' } },
        'slide-up': { from: { transform: 'translateY(100%)' }, to: { transform: 'none' } },
      },
      animation: {
        shimmer: 'shimmer 1.4s linear infinite',
        'fade-in': 'fade-in 140ms cubic-bezier(0.22, 1, 0.36, 1)',
        'pop-in': 'pop-in 240ms cubic-bezier(0.22, 1, 0.36, 1)',
        'slide-right': 'slide-right 240ms cubic-bezier(0.22, 1, 0.36, 1)',
        'slide-left': 'slide-left 240ms cubic-bezier(0.22, 1, 0.36, 1)',
        'slide-up': 'slide-up 240ms cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
};
