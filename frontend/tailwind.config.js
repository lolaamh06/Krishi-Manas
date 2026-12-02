import { fileURLToPath } from 'node:url';

const here = (path) => fileURLToPath(new URL(path, import.meta.url)).replaceAll('\\', '/');
const token = (name) => `var(--color-${name})`;

export default {
  content: [here('./index.html'), here('./src/**/*.{js,jsx}')],
  theme: {
    extend: {
      colors: {
        bg: token('bg'),
        surface: token('surface'),
        ink: token('ink'),
        muted: token('muted'),
        ok: token('ok'),
        warn: token('warn'),
        crit: token('crit'),
        info: token('info'),
        accent: token('accent'),
      },
    },
  },
};
