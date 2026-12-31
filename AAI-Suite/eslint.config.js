import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['_site/**'] },
  js.configs.recommended,
  { files: ['src/pwa/pwa.js'], languageOptions: { sourceType: 'script', globals: globals.browser } },
  { files: ['src/pwa/sw.js'], languageOptions: { sourceType: 'script', globals: { ...globals.serviceworker, __SHELL_FILES__: 'readonly', __LIB_FILES__: 'readonly' } } },
  { files: ['src/v2t/sw.js'], languageOptions: { sourceType: 'script', globals: { ...globals.serviceworker, __FILES__: 'readonly' } } },
  {
    files: ['src/js/**/*.js'],
    languageOptions: { globals: { ...globals.browser, L: 'readonly', Tesseract: 'readonly', pdfjsLib: 'readonly' } },
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
    },
  },
  {
    files: ['*.mjs', 'tests/**/*.js', '*.config.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
