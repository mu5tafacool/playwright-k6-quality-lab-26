// What a failed mobile test leaves behind, and a one-page summary of the run.
// Playwright gives screenshots, traces and an HTML report for free; WebdriverIO does not, so a
// test that fails on a CI emulator would leave only the Appium log to read. With these hooks a
// failure saves what the screen showed (PNG) and the UI tree the locators ran against (XML).
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, relative } from 'node:path';

import { browser } from '@wdio/globals';

interface TestResult {
  suite: string;
  title: string;
  passed: boolean;
  seconds: number;
  error?: string;
  files?: string[];
}

// The launcher loads this file first and sets the marker; the test workers it starts inherit it.
// So only the launcher, once per run, clears what the previous run left.
const isLauncher = process.env.MOBILE_RUN_ID === undefined;
process.env.MOBILE_RUN_ID ??= String(process.pid);

/** Turns a test title into a short, safe file name. */
const fileName = (text: string): string =>
  text
    .replace(/\[known issue[^\]]*\]|@\w+/g, '')
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
    .toLowerCase();

/** The error in one line: the first line plus any Expected / Received lines, without colours. */
function shortError(error: unknown): string {
  const lines = (error instanceof Error ? error.message : String(error))
    // eslint-disable-next-line no-control-regex -- strips terminal colour codes
    .replace(/\u001b\[[0-9;]*m/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const detail = lines.slice(1).filter((line) => /^(Expected|Received)/.test(line));
  return [lines[0] ?? '', ...detail].join(' · ').slice(0, 300);
}

/**
 * Text that is safe inside a Markdown table: no column breaks, and no "@word" that GitHub would
 * turn into a link to a user of that name (a zero-width space after "@" stops it).
 */
const markdown = (text: string): string =>
  text.replace(/\|/g, '\\|').replace(/@(?=\w)/g, '@\u200b');

/** GitHub link to an issue of this repo in CI, plain "#N" on a laptop. */
function issueLink(issue: string): string {
  const { GITHUB_SERVER_URL: server, GITHUB_REPOSITORY: repo } = process.env;
  return server && repo ? `[#${issue}](${server}/${repo}/issues/${issue})` : `#${issue}`;
}

/** A path as a reader of the repo knows it: mobile/reports/failures. */
const shownPath = (path: string): string =>
  relative(join(import.meta.dirname, '../..'), path).replaceAll('\\', '/');

const TAG = /(?:^|\s)@(\w+)/g;
const KNOWN_ISSUE = /\s*\[known issue #(\d+): ([^\]]+)\]/;

/**
 * Splits "Login @auth › rejects ... [known issue #28: bug] @known_issue @security" into a readable
 * name ("Login › rejects ... — known issue #28: bug") and its tags as code (`@auth` ...).
 */
function readable(r: TestResult): { name: string; tags: string } {
  const full = `${r.suite} › ${r.title}`;
  const known = KNOWN_ISSUE.exec(full);
  const name = full.replace(KNOWN_ISSUE, '').replace(TAG, '').trim();
  return {
    name:
      markdown(name) +
      (known ? ` — known issue ${issueLink(known[1]!)}: ${markdown(known[2]!)}` : ''),
    tags: [...full.matchAll(TAG)].map((m) => `\`@${m[1]}\``).join(' '),
  };
}

interface TestName {
  parent: string;
  title: string;
}

interface TestOutcome {
  passed: boolean;
  duration: number;
  error?: unknown;
}

const reportPaths = (reportsDir: string) => ({
  failuresDir: join(reportsDir, 'failures'),
  resultsFile: join(reportsDir, 'results.jsonl'),
  summaryFile: join(reportsDir, 'summary.md'),
});

/** Adds one test to the summary. Saves a screenshot and the UI tree only when the test failed. */
export async function saveResult(
  reportsDir: string,
  test: TestName,
  result: TestOutcome,
): Promise<void> {
  const { failuresDir, resultsFile } = reportPaths(reportsDir);
  const record: TestResult = {
    suite: test.parent,
    title: test.title,
    passed: result.passed,
    seconds: Math.round(result.duration / 100) / 10,
  };
  if (!result.passed) {
    record.error = shortError(result.error);
    mkdirSync(failuresDir, { recursive: true });
    const base = join(failuresDir, fileName(`${test.parent} ${test.title}`));
    // Evidence is best effort: a crashed session must not hide the real test error.
    record.files = [];
    try {
      await browser.saveScreenshot(`${base}.png`);
      record.files.push(`${base}.png`);
    } catch {
      /* no screen to capture */
    }
    try {
      writeFileSync(`${base}.xml`, await browser.getPageSource());
      record.files.push(`${base}.xml`);
    } catch {
      /* no UI tree to read */
    }
  }
  mkdirSync(reportsDir, { recursive: true });
  appendFileSync(resultsFile, `${JSON.stringify(record)}\n`);
}

export function reportHooks(reportsDir: string, heading: string) {
  const { failuresDir, resultsFile, summaryFile } = reportPaths(reportsDir);
  if (isLauncher) {
    for (const old of [failuresDir, resultsFile, summaryFile])
      rmSync(old, { recursive: true, force: true });
  }

  return {
    /** Runs in the test worker after every test. */
    async afterTest(test: TestName, _context: unknown, result: TestOutcome): Promise<void> {
      await saveResult(reportsDir, test, result);
    },

    /** Runs once in the launcher after all workers: writes summary.md. */
    onComplete(
      _exitCode: number,
      _config: unknown,
      capabilities: WebdriverIO.Capabilities[],
    ): void {
      if (!existsSync(resultsFile)) return;
      const platform = capabilities[0]?.platformName ?? 'mobile';
      const results = readFileSync(resultsFile, 'utf8')
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line) as TestResult);
      rmSync(resultsFile);

      const failed = results.filter((r) => !r.passed);
      const known = results.filter((r) => r.passed && r.title.includes('@known_issue'));
      const icon = (r: TestResult) =>
        !r.passed ? '❌' : r.title.includes('@known_issue') ? '⚠️' : '✅';

      const lines = [
        `## ${heading} (${platform})`,
        '',
        `${results.length - failed.length} passed, ${failed.length} failed` +
          (known.length ? ` (${known.length} of the passed confirm a known app bug ⚠️)` : ''),
        '',
        '| | Test | Tags | Time |',
        '| --- | --- | --- | ---: |',
        ...results.map((r) => {
          const { name, tags } = readable(r);
          return `| ${icon(r)} | ${name} | ${tags} | ${r.seconds}\u00a0s |`;
        }),
      ];
      if (failed.length) {
        lines.push('', '### Failures', '');
        for (const r of failed) lines.push(`- **${readable(r).name}**: ${markdown(r.error ?? '')}`);
        lines.push(
          '',
          `Screenshot (\`.png\`) and UI tree (\`.xml\`) of each failure are in \`${shownPath(failuresDir)}/\` ` +
            '(CI: the reports artifact of this job).',
        );
      }
      writeFileSync(summaryFile, `${lines.join('\n')}\n`);
      console.log(`\nMobile summary: ${summaryFile}`);
    },
  };
}
