/**
 * Reads Playwright's JSON report and turns it into one flat record per test that did not
 * end as expected. Only the fields the triage needs are kept.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

interface JsonError {
  message?: string;
  stack?: string;
  snippet?: string;
  location?: { file: string; line: number; column: number };
}

interface JsonResult {
  retry: number;
  status: 'passed' | 'failed' | 'timedOut' | 'skipped' | 'interrupted';
  duration: number;
  errors?: JsonError[];
  error?: JsonError;
}

interface JsonTest {
  projectName: string;
  expectedStatus: string;
  status: 'expected' | 'unexpected' | 'flaky' | 'skipped';
  annotations: { type: string; description?: string }[];
  results: JsonResult[];
}

interface JsonSpec {
  title: string;
  file: string;
  line: number;
  tests: JsonTest[];
}

interface JsonSuite {
  title: string;
  specs?: JsonSpec[];
  suites?: JsonSuite[];
}

export interface JsonReport {
  config?: { rootDir?: string };
  suites: JsonSuite[];
  errors?: JsonError[];
  stats?: { expected: number; unexpected: number; flaky: number; skipped: number };
}

export interface Attempt {
  retry: number;
  status: JsonResult['status'];
  durationMs: number;
  /** First error of the attempt, ANSI codes removed, absolute paths made relative. */
  message: string;
  snippet: string;
}

export interface TestRecord {
  id: string;
  title: string;
  location: string;
  project: string;
  /** Playwright's verdict: unexpected = failed, flaky = passed on retry, expected = test.fail() held. */
  outcome: JsonTest['status'];
  expectedStatus: string;
  knownIssue?: string;
  attempts: Attempt[];
}

export interface RunSummary {
  passed: number;
  failed: number;
  flaky: number;
  skipped: number;
}

// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;]*m/g;

export function cleanText(text: string | undefined, rootDir: string): string {
  if (!text) return '';
  let clean = text.replace(ANSI, '');
  if (rootDir) clean = clean.split(rootDir + path.sep).join('');
  return clean.trim();
}

export function loadReport(file: string): JsonReport {
  return JSON.parse(readFileSync(file, 'utf8')) as JsonReport;
}

function* specsOf(suites: JsonSuite[], parents: string[] = []): Generator<[JsonSpec, string[]]> {
  for (const suite of suites) {
    const trail = suite.title && !suite.title.endsWith('.ts') ? [...parents, suite.title] : parents;
    for (const spec of suite.specs ?? []) yield [spec, trail];
    yield* specsOf(suite.suites ?? [], trail);
  }
}

/**
 * Tests worth triaging: failed, flaky, and expected failures (test.fail) so the report can
 * say which known issues still reproduce.
 */
export function collectRecords(report: JsonReport): TestRecord[] {
  const rootDir = report.config?.rootDir ?? '';
  const records: TestRecord[] = [];

  for (const [spec, trail] of specsOf(report.suites)) {
    for (const test of spec.tests) {
      const failedSomewhere = test.results.some((r) => r.status !== 'passed');
      const knownIssue = test.annotations.find((a) => a.type === 'known issue')?.description;
      const relevant =
        test.status === 'unexpected' || test.status === 'flaky' || (knownIssue && failedSomewhere);
      if (!relevant) continue;

      records.push({
        id: `T${records.length + 1}`,
        title: [...trail, spec.title].join(' › '),
        location: `${cleanText(spec.file, rootDir)}:${spec.line}`,
        project: test.projectName,
        outcome: test.status,
        expectedStatus: test.expectedStatus,
        knownIssue,
        attempts: test.results.map((r) => {
          const error = r.errors?.[0] ?? r.error;
          return {
            retry: r.retry,
            status: r.status,
            durationMs: Math.round(r.duration),
            message: cleanText(error?.message, rootDir),
            snippet: cleanText(error?.snippet, rootDir),
          };
        }),
      });
    }
  }
  return records;
}

export function summarise(report: JsonReport): RunSummary {
  const s = report.stats ?? { expected: 0, unexpected: 0, flaky: 0, skipped: 0 };
  return { passed: s.expected, failed: s.unexpected, flaky: s.flaky, skipped: s.skipped };
}
