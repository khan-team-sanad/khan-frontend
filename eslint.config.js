import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import khan from './eslint/khan-plugin.js';

const browserGlobals = {
  window: 'readonly',
  document: 'readonly',
  navigator: 'readonly',
  location: 'readonly',
  localStorage: 'readonly',
  sessionStorage: 'readonly',
  console: 'readonly',
  setTimeout: 'readonly',
  clearTimeout: 'readonly',
  setInterval: 'readonly',
  clearInterval: 'readonly',
  requestAnimationFrame: 'readonly',
  cancelAnimationFrame: 'readonly',
  queueMicrotask: 'readonly',
  fetch: 'readonly',
  URL: 'readonly',
  URLSearchParams: 'readonly',
  FormData: 'readonly',
  File: 'readonly',
  Blob: 'readonly',
  Intl: 'readonly',
  AbortController: 'readonly',
  HTMLElement: 'readonly',
  Event: 'readonly',
  CustomEvent: 'readonly',
  KeyboardEvent: 'readonly',
  MutationObserver: 'readonly',
  structuredClone: 'readonly',
  crypto: 'readonly',
};

const nodeGlobals = {
  process: 'readonly',
  global: 'readonly',
  globalThis: 'readonly',
  __dirname: 'readonly',
};

/** R1: components and pages talk to the server through hooks only. */
const R1_PATTERNS = [
  {
    group: ['axios'],
    message:
      'R1: components/pages must not import axios. Use a hook from hooks/queries or hooks/mutations.',
  },
  {
    group: ['@/services/*', '**/services/*', '@/api/client', '**/api/client'],
    message: 'R1: components/pages must not import services or the API client. Use a hook.',
  },
];

/** R4: nothing in src/ imports from src/mocks/ except main.jsx. */
const R4_PATTERNS = [
  {
    group: ['@/mocks', '@/mocks/*', '**/mocks', '**/mocks/*'],
    message: 'R4: src/ must not import from src/mocks/ (only main.jsx may).',
  },
];

export default [
  {
    ignores: [
      'dist/**',
      'dist-demo/**',
      'coverage/**',
      'node_modules/**',
      'public/mockServiceWorker.js',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: browserGlobals,
    },
    plugins: { 'react-hooks': reactHooks, 'jsx-a11y': jsxA11y, khan },
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      // A labelled scroll region (role="region") must be focusable to scroll by keyboard
      // (WCAG 2.1.1, axe scrollable-region-focusable).
      'jsx-a11y/no-noninteractive-tabindex': [
        'error',
        { tags: [], roles: ['tabpanel', 'region'], allowExpressionValues: true },
      ],
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'khan/jsx-uses-vars': 'error',
      'khan/no-physical-direction': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
    },
  },
  {
    files: ['src/**/*.{js,jsx}'],
    ignores: ['src/main.jsx', 'src/mocks/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: R4_PATTERNS }],
    },
  },
  {
    files: ['src/components/**/*.{js,jsx}', 'src/pages/**/*.{js,jsx}', 'src/layouts/**/*.{js,jsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [...R1_PATTERNS, ...R4_PATTERNS] }],
      // R9: no raw hex colours inside components/pages.
      'khan/no-hex-colors': 'error',
    },
  },
  {
    files: ['src/mocks/**/*.{js,jsx}'],
    rules: {
      'no-console': 'off',
    },
  },
  {
    files: ['tests/**/*.{js,jsx}', '**/*.test.{js,jsx}', '*.config.js', 'eslint/**/*.js'],
    languageOptions: {
      globals: { ...browserGlobals, ...nodeGlobals },
    },
  },
];
