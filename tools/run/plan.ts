/**
 * Turns `npm run qa` options into the exact runner commands: Playwright, pytest, WebdriverIO, k6.
 * Pure: the caller passes the test files it found, so every mapping is unit tested.
 */
import path from 'node:path';
import { UsageError, type RunOptions, type Suite } from './options';

export type Need =
  'quickpizza' | 'browser' | 'device' | 'apk' | 'simulator' | 'ios-app' | 'uv' | 'k6';

export interface Step {
  runner: 'Playwright' | 'pytest' | 'WebdriverIO' | 'k6';
  suites: Suite[];
  command: string;
  args: string[];
  /** Working directory, relative to the repo root. */
  cwd: string;
  /** What must be available before the step can run; checked by the CLI. */
  needs: Need[];
}

export interface Plan {
  steps: Step[];
  skipped: { suite: Suite; reason: string }[];
  notes: string[];
}

/** Test files per suite, relative to the repo root. */
export type SuiteFiles = Record<Suite, string[]>;

const PLAYWRIGHT_PROJECTS: Partial<Record<Suite, string[]>> = {
  // Firefox and WebKit are nightly-only projects (ALL_BROWSERS=true); qa keeps to Chromium.
  ui: ['ui', 'ui-signed-in', 'mobile-web'],
  api: ['api'],
  tools: ['tools'],
};

interface MobileRun {
  config: string;
  needs: Need[];
}

/** One run per app, the Sauce Labs demo app and our own QuickPizza app: Android, or iOS (--ios). */
const MOBILE_RUNS: { suite: Suite; android: MobileRun; ios: MobileRun }[] = [
  {
    suite: 'mobile',
    android: { config: 'config/wdio.android.conf.ts', needs: ['device'] },
    ios: { config: 'config/wdio.ios.conf.ts', needs: ['simulator'] },
  },
  {
    suite: 'app',
    android: {
      config: 'config/wdio.quickpizza.android.conf.ts',
      needs: ['device', 'apk', 'quickpizza'],
    },
    ios: {
      config: 'config/wdio.quickpizza.ios.conf.ts',
      needs: ['simulator', 'ios-app', 'quickpizza'],
    },
  },
];

export const RUNNER: Record<Suite, Step['runner']> = {
  ui: 'Playwright',
  api: 'Playwright',
  tools: 'Playwright',
  py: 'pytest',
  mobile: 'WebdriverIO',
  app: 'WebdriverIO',
  perf: 'k6',
};

const escapeRegex = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * One regular expression for Playwright's --grep and Mocha's grep. Both match it against the
 * full title plus tags ("Checkout places an order @smoke @payment"), case-insensitively.
 */
export function titleFilter(o: Pick<RunOptions, 'tags' | 'skipTags' | 'grep'>): string | undefined {
  const parts = [
    ...o.tags.map((anyOf) => `(?=.*(?:${anyOf.map((t) => `@${t}`).join('|')})(?!\\w))`),
    ...(o.grep ? [`(?=.*${escapeRegex(o.grep)})`] : []),
    ...o.skipTags.map((t) => `(?!.*@${t}(?!\\w))`),
  ];
  return parts.length > 0 ? `^${parts.join('')}` : undefined;
}

/** The same selection as a pytest marker expression: "(smoke or security) and not known_issue". */
export function markerExpression(o: Pick<RunOptions, 'tags' | 'skipTags'>): string | undefined {
  const parts = [
    ...o.tags.map((anyOf) => (anyOf.length > 1 ? `(${anyOf.join(' or ')})` : anyOf[0])),
    ...o.skipTags.map((t) => `not ${t}`),
  ];
  return parts.length > 0 ? parts.join(' and ') : undefined;
}

/** pytest -k matches test names, which are snake_case: "never returns meat" → never_returns_meat. */
export const nameExpression = (grep: string): string =>
  grep.replace(/\W+/g, '_').replace(/^_+|_+$/g, '');

/** Why a suite cannot run with these options, or undefined when it can. */
function unsupported(suite: Suite, o: RunOptions): string | undefined {
  if (suite === 'perf') {
    const testOnly = o.tags.length || o.skipTags.length || o.grep || o.file || o.repeat;
    if (testOnly || o.workers || o.changed || o.list) {
      return 'perf runs a k6 script and takes only --profile (smoke, load, stress)';
    }
    return undefined;
  }
  if (o.changed && !PLAYWRIGHT_PROJECTS[suite]) return '--changed works only for ui, api and tools';
  const onDevice = MOBILE_RUNS.some((run) => run.suite === suite);
  if (onDevice && o.list) return 'WebdriverIO cannot list tests without running them';
  if (onDevice && o.workers) return 'one device runs one test at a time';
  return undefined;
}

function matchingFiles(files: string[], needle: string | undefined): string[] {
  if (!needle) return files;
  const lower = needle.toLowerCase();
  return files.filter((file) => path.basename(file).toLowerCase().includes(lower));
}

/**
 * What a Playwright run needs before it starts. Only ui tests launch a browser (API tests use
 * the HTTP `request` fixture, lint keeps it that way); ui and api both need QuickPizza; tools
 * needs nothing. --list only reads files, and --ui-mode opens its own window first.
 */
function playwrightNeeds(suites: readonly Suite[], o: RunOptions): Need[] {
  if (o.list) return [];
  if (o.uiMode) return ['browser'];
  const needs: Need[] = [];
  if (suites.includes('ui')) needs.push('browser');
  if (suites.some((s) => s !== 'tools')) needs.push('quickpizza');
  return needs;
}

export function buildPlan(o: RunOptions, files: SuiteFiles): Plan {
  const plan: Plan = { steps: [], skipped: [], notes: [] };
  const selected = new Map<Suite, string[]>();

  for (const suite of o.suites) {
    const reason =
      unsupported(suite, o) ??
      (suite !== 'perf' && matchingFiles(files[suite], o.file).length === 0
        ? `no test file name contains "${o.file}"`
        : undefined);
    if (!reason) {
      selected.set(suite, suite === 'perf' ? [] : matchingFiles(files[suite], o.file));
    } else if (o.fromAll) {
      plan.skipped.push({ suite, reason });
    } else {
      const names = suite === 'perf' ? [] : files[suite].map((f) => path.basename(f));
      throw new UsageError(
        `${suite}: ${reason}.${names.length ? ` Files: ${names.join(', ')}` : ''}`,
      );
    }
  }

  if (selected.size === 0) {
    const names = o.suites.flatMap((s) =>
      s === 'perf' ? [] : files[s].map((f) => path.basename(f)),
    );
    throw new UsageError(
      o.file
        ? `No test file name contains "${o.file}". Files: ${[...new Set(names)].join(', ')}`
        : 'Nothing to run with these options.',
    );
  }

  const filter = titleFilter(o);
  const filtered = o.file !== undefined;

  // Playwright: ui, api and tools in one run, so they share one HTML report.
  const playwright = [...selected.keys()].filter((s) => PLAYWRIGHT_PROJECTS[s]);
  if (playwright.length > 0) {
    plan.steps.push({
      runner: 'Playwright',
      suites: playwright,
      command: 'npx',
      args: [
        'playwright',
        'test',
        ...playwright.flatMap((s) => PLAYWRIGHT_PROJECTS[s]!.map((p) => `--project=${p}`)),
        ...(filtered ? playwright.flatMap((s) => selected.get(s)!) : []),
        ...(filter ? [`--grep=${filter}`] : []),
        ...(o.repeat ? [`--repeat-each=${o.repeat}`] : []),
        ...(o.workers ? [`--workers=${o.workers}`] : []),
        ...(o.headed ? ['--headed'] : []),
        ...(o.debug ? ['--debug'] : []),
        ...(o.uiMode ? ['--ui'] : []),
        ...(o.changed ? ['--only-changed=origin/main'] : []),
        ...(o.list ? ['--list'] : []),
      ],
      cwd: '.',
      needs: playwrightNeeds(playwright, o),
    });
  }

  if (selected.has('py')) {
    const marker = markerExpression(o);
    plan.steps.push({
      runner: 'pytest',
      suites: ['py'],
      command: 'uv',
      args: [
        'run',
        'pytest',
        ...(o.list ? ['--collect-only', '-q'] : ['-n', String(o.workers ?? 'auto')]),
        ...(filtered ? selected.get('py')!.map((f) => path.relative('api-python', f)) : []),
        ...(marker ? ['-m', marker] : []),
        ...(o.grep ? ['-k', nameExpression(o.grep)] : []),
        ...(o.repeat ? ['--count', String(o.repeat)] : []),
      ],
      cwd: 'api-python',
      needs: o.list ? ['uv'] : ['uv', 'quickpizza'],
    });
  }

  for (const { suite, android, ios } of MOBILE_RUNS) {
    const files = selected.get(suite);
    if (!files) continue;
    const { config, needs } = o.ios ? ios : android;
    // WebdriverIO repeats only named spec files, so --repeat names them all when no --file is set.
    const specs = filtered || o.repeat ? files : [];
    plan.steps.push({
      runner: 'WebdriverIO',
      suites: [suite],
      command: 'npx',
      args: [
        'wdio',
        'run',
        config,
        ...specs.flatMap((f) => ['--spec', path.relative('mobile', f)]),
        ...(filter ? ['--mochaOpts.grep', `/${filter}/i`] : []),
        ...(o.repeat ? ['--repeat', String(o.repeat)] : []),
      ],
      cwd: 'mobile',
      needs,
    });
  }

  if (selected.has('perf')) {
    plan.steps.push({
      runner: 'k6',
      suites: ['perf'],
      command: 'k6',
      args: ['run', `perf/${o.profile}.js`],
      cwd: '.',
      needs: ['k6', 'quickpizza'],
    });
  }

  // In a run of several suites a tag may exist in only some of them; that is not a failure.
  const several = plan.steps.length > 1 || o.fromAll;
  if (several) plan.steps.find((s) => s.runner === 'Playwright')?.args.push('--pass-with-no-tests');

  const browserFlags = o.headed || o.debug || o.uiMode;
  if (browserFlags && plan.steps.some((s) => s.runner !== 'Playwright')) {
    plan.notes.push('--headed, --debug and --ui-mode change only the Playwright run.');
  }
  return plan;
}
