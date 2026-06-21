import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

// Flat config (ESLint v9+/v10). Replaces the legacy .eslintrc.cjs.
// React version is pinned explicitly — eslint-plugin-react's "detect" path
// is incompatible with ESLint 10 (it calls the removed getFilename()).
// We use the classic react-hooks rules (rules-of-hooks + exhaustive-deps);
// the newer react-compiler rules are intentionally not enabled here.
export default [
  { ignores: ['dist', 'node_modules'] },
  { settings: { react: { version: '19.2' } } },

  js.configs.recommended,
  react.configs.flat.recommended,
  react.configs.flat['jsx-runtime'],

  // Browser source (the React app)
  {
    files: ['**/*.{js,jsx}'],
    ignores: ['*.config.js', 'scripts/**'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      // The project uses convention over PropTypes.
      'react/prop-types': 'off',
      'react/jsx-no-target-blank': 'off',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },

  // Entry point defines route components inline; fast-refresh doesn't apply.
  {
    files: ['src/main.jsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },

  // Node-land: build/config scripts run under Node, not the browser.
  {
    files: ['*.config.js', 'scripts/**/*.{js,mjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.node },
    },
  },
];
