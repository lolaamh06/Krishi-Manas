import js from '@eslint/js';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/coverage/**',
      'playwright-report/**',
      'test-results/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx,mjs}'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  },
  {
    files: ['frontend/src/**/*.{js,jsx}'],
    plugins: { react, 'react-hooks': reactHooks },
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    settings: { react: { version: '19' } },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules,
      ...reactHooks.configs.recommended.rules,
      // The project documents props with JSDoc, not PropTypes (docs/decisions.md).
      'react/prop-types': 'off',
    },
  },
  {
    // React Three Fiber writes three.js properties as JSX props (position, args, intensity), not DOM attributes.
    files: ['frontend/src/shared/three/**/*.jsx'],
    rules: { 'react/no-unknown-property': 'off' },
  },
  {
    files: ['*.js', 'backend/**/*.js', 'scripts/**/*.{js,mjs}', 'frontend/*.js'],
    languageOptions: { globals: globals.node },
  },
  {
    // Playwright specs run in Node and also pass callbacks into the browser page.
    files: ['frontend/tests/**/*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
