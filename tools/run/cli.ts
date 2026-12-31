/**
 * One command for every suite: npm run qa -- <suites> [options]. Run with --help for examples.
 *
 * It maps the same options to each runner (Playwright, pytest, WebdriverIO, k6), prints the exact
 * command before running it, checks that QuickPizza or the device is there first, and ends with a
 * summary. Suites named on the command line must run; suites that come from `all` are skipped,
 * with the reason, when they cannot run (for example mobile without an emulator).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, globSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { env } from '../../src/config/env';
import { parseOptions, TAG_NAMES, UsageError } from './options';
import { buildPlan, RUNNER, type Need, type Step, type SuiteFiles } from './plan';

const root = path.resolve(__dirname, '../..');

const HELP = `
Run any test suite with one command shape.

  npm run qa -- <suites> [options]

Suites   all (default) = ui, api, tools, py, mobile (Sauce Labs app), app (our QuickPizza app)
         perf runs only when named

Select
  -t, --tag <a,b>        tests with tag a OR b; repeat --tag for AND   --tag smoke
      --skip-tag <a>     leave out tests with this tag                 --skip-tag known_issue
  -g, --grep <text>      test name contains the text                   --grep vegetarian
  -f, --file <part>      test file name contains the text              --file cart
      --changed          only tests affected by changes vs origin/main (ui, api, tools)

Run
  -r, --repeat <n>       run each selected test n times (flaky check)  --repeat 10
  -w, --workers <n>      parallel workers (Playwright, pytest)
      --ios              mobile and app: iOS simulator instead of Android
      --headed           show the browser
      --debug            step through with the Playwright Inspector
      --ui-mode          open Playwright UI mode (watch, time travel)
      --profile <name>   k6 profile for perf: smoke (default), load, stress

Inspect
      --list             list the selected tests without running them
      --dry              print the commands without running them

Examples
  npm run qa -- all --tag smoke                 smoke tests of every suite
  npm run qa -- api py --tag security           security tests of both API suites
  npm run qa -- ui --file home --headed         one UI file with the browser visible
  npm run qa -- mobile --tag checkout --skip-tag known_issue
  npm run qa -- app --ios --tag smoke           smoke tests of our app on iOS
  npm run qa -- ui --grep "Love it" --repeat 10 flaky check of one test
  npm run qa -- perf --profile load

Tags: ${TAG_NAMES.join(', ')} (tags.json)
`;

function findFiles(): SuiteFiles {
  const find = (pattern: string) => globSync(pattern, { cwd: root }).sort();
  return {
    ui: find('tests/ui/**/*.spec.ts'),
    api: find('tests/api/**/*.spec.ts'),
    tools: find('tests/tools/**/*.spec.ts'),
    py: find('api-python/tests/**/test_*.py'),
    mobile: find('mobile/tests/*.e2e.ts'),
    app: find('mobile/tests/quickpizza/*.e2e.ts'),
    perf: [],
  };
}

const quote = (arg: string): string => (/^[\w@%+=:,./-]+$/.test(arg) ? arg : `'${arg}'`);
const shown = (step: Step): string =>
  `${step.cwd === '.' ? '' : `cd ${step.cwd} && `}${[step.command, ...step.args].map(quote).join(' ')}`;

const labelOf = (step: Step): string => `${step.runner} (${step.suites.join(', ')})`;

const succeeds = (command: string, args: string[]): boolean =>
  spawnSync(command, args, { stdio: 'ignore' }).status === 0;

async function missing(need: Need): Promise<string | undefined> {
  switch (need) {
    case 'quickpizza':
      try {
        await fetch(env.baseUrl, { signal: AbortSignal.timeout(3_000) });
        return undefined;
      } catch {
        return `QuickPizza is not reachable at ${env.baseUrl}. Start it with: npm run app:up`;
      }
    case 'browser':
      // After a Playwright update the new browser build must be downloaded once.
      return existsSync(chromium.executablePath())
        ? undefined
        : 'the browser for this Playwright version is not installed. Run: npx playwright install chromium';
    case 'device': {
      const adb = spawnSync('adb', ['devices'], { encoding: 'utf8' });
      const online = adb.status === 0 && /\tdevice$/m.test(adb.stdout);
      return online
        ? undefined
        : 'no Android device or emulator is connected. Start one with: npm run mobile:emulator';
    }
    case 'apk':
      return existsSync(path.join(root, 'apps/quickpizza-mobile/build/QuickPizza.apk'))
        ? undefined
        : 'the app is not built. In apps/quickpizza-mobile run: npm ci && npm run build:android';
    case 'simulator':
      // The run picks and starts the simulator itself; here it only has to be possible.
      return succeeds('xcrun', ['simctl', 'list', 'devices'])
        ? undefined
        : 'iOS tests need macOS with Xcode and an iOS simulator';
    case 'ios-app':
      return existsSync(path.join(root, 'apps/quickpizza-mobile/build/QuickPizza.app'))
        ? undefined
        : 'the app is not built. In apps/quickpizza-mobile run: npm ci && npm run build:ios';
    case 'uv':
      return succeeds('uv', ['--version'])
        ? undefined
        : 'uv is not installed (see api-python/README.md)';
    case 'k6':
      return succeeds('k6', ['version']) ? undefined : 'k6 is not installed (brew install k6)';
  }
}

async function main(): Promise<number> {
  const options = parseOptions(process.argv.slice(2));
  if (options.help) {
    console.log(HELP);
    return 0;
  }
  const plan = buildPlan(options, findFiles());
  plan.notes.forEach((note) => console.log(`note: ${note}`));

  if (options.dry) {
    plan.steps.forEach((step) => console.log(shown(step)));
    plan.skipped.forEach(({ suite, reason }) => console.log(`# skipped ${suite}: ${reason}`));
    return 0;
  }

  const results: { label: string; outcome: string; ok: boolean }[] = plan.skipped.map((s) => ({
    label: `${RUNNER[s.suite]} (${s.suite})`,
    outcome: `skipped: ${s.reason}`,
    ok: true,
  }));

  // Check every step before running any, so a missing device is reported now, not after the
  // web suites ran for minutes.
  const runnable: Step[] = [];
  for (const step of plan.steps) {
    const problems = new Map<Need, string>();
    for (const need of step.needs) {
      const problem = await missing(need);
      if (problem) problems.set(need, problem);
    }
    if (problems.size === 0) {
      runnable.push(step);
      continue;
    }
    // A missing QuickPizza or browser is a setup error, so it always stops the run. A missing
    // device, build or tool only skips its own suite, and only when that suite came from `all`.
    const message = [...problems.values()].join('; ');
    const setupError = problems.has('quickpizza') || problems.has('browser');
    if (setupError || !options.fromAll) throw new UsageError(`${labelOf(step)}: ${message}`);
    results.push({ label: labelOf(step), outcome: `skipped: ${message}`, ok: true });
  }

  for (const step of runnable) {
    const label = labelOf(step);
    console.log(`\n▶ ${label}\n  ${shown(step)}\n`);
    if (step.runner === 'k6') mkdirSync(path.join(root, 'perf/results'), { recursive: true });
    const run = spawnSync(step.command, step.args, {
      cwd: path.join(root, step.cwd),
      stdio: 'inherit',
    });
    // pytest exits 5 when no test matches the selection; in a run of several suites that is fine.
    const noTests = step.runner === 'pytest' && run.status === 5;
    const ok = run.status === 0 || (noTests && (plan.steps.length > 1 || options.fromAll));
    const outcome = run.status === 0 ? 'passed' : noTests ? 'no matching tests' : 'failed';
    results.push({
      label,
      outcome: ok ? outcome : `${outcome} (exit ${run.status ?? run.signal})`,
      ok,
    });
  }

  if (results.length > 1) {
    const width = Math.max(...results.map((r) => r.label.length));
    console.log('\nSummary');
    for (const r of results) {
      const mark = r.outcome.startsWith('skipped') ? '–' : r.ok ? '✔' : '✘';
      console.log(`  ${mark} ${r.label.padEnd(width)}  ${r.outcome}`);
    }
  }
  return results.every((r) => r.ok) ? 0 : 1;
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    if (error instanceof UsageError) {
      console.error(`qa: ${error.message}\nRun "npm run qa -- --help" for options.`);
      process.exit(2);
    }
    throw error;
  },
);
