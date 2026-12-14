// Lint rules that keep the suite's architecture enforceable, not just documented.
// Layers: spec -> fixture (baseTest) -> page / component / flow / api client.
import js from '@eslint/js';
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';
import vocabulary from './tags.json' with { type: 'json' };

// Raw Playwright queries belong in page objects and components, never in specs.
const rawLocatorInSpec = {
  selector:
    "CallExpression[callee.type='MemberExpression'][callee.object.name='page'][callee.property.name=/^(locator|getBy[A-Z]\\w*|\\$|\\$\\$|frameLocator)$/]",
  message:
    'Specs must not query the page directly. Add a locator or action to a page object or component in src/.',
};

// API specs stay HTTP-only: any of these fixtures would launch a browser for nothing.
const browserFixtureInApiSpec = {
  selector:
    'ArrowFunctionExpression > ObjectPattern.params > Property[key.name=/^(page|context|browser|signedInUser|[a-z]\\w*Page)$/]',
  message:
    'API specs run without a browser. Use the API client fixtures (anonymousApi, userApi, newUser) instead of page, context, browser or page objects.',
};

export default tseslint.config(
  {
    ignores: ['node_modules/', 'playwright-report/', 'test-results/', 'perf/results/', '.auth/'],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Framework code: may use Playwright directly, but never reaches into specs.
  {
    files: ['src/**/*.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        { patterns: [{ group: ['**/tests/**'], message: 'src/ must not import from tests/.' }] },
      ],
    },
  },

  // Specs: behaviour only, built on the shared fixtures.
  {
    files: ['tests/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-wait-for-timeout': 'error',
      // Tags come from tags.json; specs use the typed `tag` constants, which are always arrays here.
      'playwright/valid-test-tags': [
        'error',
        { allowedTags: Object.keys(vocabulary.tags).map((name) => `@${name}`) },
      ],
      'playwright/no-networkidle': 'error',
      'playwright/no-force-option': 'error',
      'playwright/no-conditional-in-test': 'error',
      'playwright/no-focused-test': 'error',
      'playwright/no-page-pause': 'error',
      'playwright/no-skipped-test': ['error', { allowConditional: true }],
      'playwright/expect-expect': [
        'error',
        // Page-object guards named expectX() count as assertions.
        { assertFunctionPatterns: ['^expect[A-Z]\\w*$', '^\\w+\\.expect[A-Z]\\w*$'] },
      ],
      'no-restricted-syntax': ['error', rawLocatorInSpec],
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@playwright/test',
              message:
                "Import test and expect from '@/fixtures/baseTest' so shared fixtures apply.",
              allowTypeImports: true,
            },
          ],
          patterns: [
            {
              group: ['**/src/**'],
              message:
                "Use the '@/' alias (for example '@/pages/HomePage') instead of a relative path.",
            },
          ],
        },
      ],
    },
  },

  {
    files: ['tests/api/**/*.ts'],
    rules: { 'no-restricted-syntax': ['error', rawLocatorInSpec, browserFixtureInApiSpec] },
  },

  // Framework self-tests exercise raw Playwright behaviour on purpose; tool unit tests need
  // no app fixtures.
  {
    files: ['tests/ui/framework/**/*.ts', 'tests/tools/**/*.ts'],
    rules: {
      'no-restricted-syntax': 'off',
      '@typescript-eslint/no-restricted-imports': 'off',
    },
  },

  // Mobile framework code (Appium + WebdriverIO): same layering, never reaches into specs.
  {
    files: ['mobile/src/**/*.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['**/tests/**'], message: 'mobile/src/ must not import from tests/.' },
          ],
        },
      ],
    },
  },

  // Mobile specs: behaviour only. Locators live in screen objects (mobile/src/screens).
  {
    files: ['mobile/tests/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression[callee.name=/^\\$\\$?$/]',
          message: 'Specs must not query elements. Add a locator or action to a screen object.',
        },
        {
          selector:
            'CallExpression[callee.object.name=/^(it|describe)$/][callee.property.name=/^(only|skip)$/]',
          message: 'No focused or skipped tests. Mark app bugs with knownIssue() instead of skip.',
        },
        {
          // Typed constants catch a typo like '@smok' at compile time; a raw string never would.
          selector:
            'CallExpression > Literal[value=/(^|\\s)@\\w/], CallExpression > TemplateLiteral > TemplateElement[value.raw=/(^|\\s)@\\w/]',
          message: "Write tags with tagged() and the tag constants (tag.smoke), not as '@text'.",
        },
      ],
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@wdio/globals',
              importNames: ['$', '$$', 'browser', 'driver'],
              message:
                'Specs import only expect from @wdio/globals; device access lives in screens.',
            },
          ],
          patterns: [
            {
              group: ['**/src/**'],
              message: "Use the '@mobile/' alias (for example '@mobile/screens/CartScreen.ts').",
            },
          ],
        },
      ],
    },
  },

  // k6 scripts run in the k6 runtime, not Node.
  {
    files: ['perf/**/*.js'],
    languageOptions: {
      sourceType: 'module',
      globals: { __ENV: 'readonly', __VU: 'readonly', __ITER: 'readonly', console: 'readonly' },
    },
  },

  // Node scripts and config files.
  {
    files: ['tools/**/*.{js,mjs,ts}', '*.{js,mjs,ts}'],
    languageOptions: {
      globals: { process: 'readonly', console: 'readonly', __dirname: 'readonly' },
    },
  },
);
