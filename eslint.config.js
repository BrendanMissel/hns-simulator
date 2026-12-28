import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const coreMessage =
  'packages/core runs in both the browser and the server, so it must not depend on either.';

// Everything the browser or Node adds on top of the language itself.
const platformGlobals = Object.keys({ ...globals.browser, ...globals.node }).filter(
  (name) => !(name in globals.builtin),
);

export default defineConfig(
  globalIgnores(['**/dist/', '**/coverage/', 'mockups/']),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
  },
  {
    files: ['packages/core/src/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      // An allow list: only core's own files. A path through src/ leads into another package. Add a library here once core needs it
      // and it is known to work in both places.
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { regex: '^(?!\\./|\\.\\./|zod$)|(^|/)(src|node_modules)/', message: coreMessage },
          ],
        },
      ],
      'no-restricted-syntax': ['error', { selector: 'ImportExpression', message: coreMessage }],
      'no-restricted-globals': [
        'error',
        ...platformGlobals.map((name) => ({ name, message: coreMessage })),
      ],
    },
  },
  prettier,
);
