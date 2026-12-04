import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type {
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
  TestStep,
} from '@playwright/test/reporter';

interface Options {
  /** Where the markdown summary is written. */
  outputFile?: string;
  /** How many rows the "slowest" tables show. */
  top?: number;
}

interface StepTiming {
  title: string;
  depth: number;
  startMs: number;
  durationMs: number;
  failed: boolean;
}

interface TestTiming {
  title: string;
  project: string;
  durationMs: number;
  steps: StepTiming[];
  error?: string;
}

/**
 * Step timeline reporter.
 *
 * Collects every `test.step` (including page-object steps from the @step decorator) with its
 * duration and writes a markdown summary:
 *   - run totals (passed / failed / flaky / skipped)
 *   - slowest steps, aggregated by title across all tests
 *   - slowest tests
 *   - for each failed test, its step timeline, so you can see where it stopped
 *
 * In GitHub Actions the same markdown is added to the job summary page.
 */
export default class StepTimelineReporter implements Reporter {
  private readonly outputFile: string;
  private readonly top: number;
  private readonly finalResults = new Map<TestCase, TestTiming>();
  private root?: Suite;

  constructor(options: Options = {}) {
    this.outputFile = options.outputFile ?? 'test-results/step-timeline.md';
    this.top = options.top ?? 5;
  }

  printsToStdio(): boolean {
    return false;
  }

  onBegin(_config: unknown, suite: Suite): void {
    this.root = suite;
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    // Keep only the latest attempt; retries overwrite earlier ones.
    const start = result.startTime.getTime();
    this.finalResults.set(test, {
      title: test.titlePath().slice(3).join(' › '),
      project: test.parent.project()?.name ?? '',
      durationMs: result.duration,
      steps: collectSteps(result.steps, start, 0),
      error: result.error?.message?.split('\n')[0],
    });
  }

  onEnd(result: FullResult): void {
    const tests = this.root?.allTests() ?? [];
    const markdown = this.render(tests, result);

    mkdirSync(dirname(this.outputFile), { recursive: true });
    writeFileSync(this.outputFile, markdown);

    const summary = process.env.GITHUB_STEP_SUMMARY;
    if (summary) appendFileSync(summary, markdown);
  }

  private render(tests: TestCase[], result: FullResult): string {
    const count = (outcome: ReturnType<TestCase['outcome']>) =>
      tests.filter((t) => t.outcome() === outcome).length;

    const lines: string[] = [
      '## Step timeline',
      '',
      `**${result.status}** in ${formatMs(result.duration)} · ` +
        `${count('expected')} passed · ${count('unexpected')} failed · ` +
        `${count('flaky')} flaky · ${count('skipped')} skipped`,
      '',
      ...this.slowestSteps(),
      ...this.slowestTests(),
      ...this.flakyTests(tests),
      ...this.failedTimelines(tests),
    ];
    return lines.join('\n') + '\n';
  }

  private slowestSteps(): string[] {
    const byTitle = new Map<string, number[]>();
    for (const t of this.finalResults.values()) {
      for (const s of t.steps) {
        byTitle.set(s.title, [...(byTitle.get(s.title) ?? []), s.durationMs]);
      }
    }
    if (byTitle.size === 0) return [];

    const rows = [...byTitle.entries()]
      .map(([title, d]) => ({ title, runs: d.length, avg: mean(d), max: Math.max(...d) }))
      .sort((a, b) => b.avg - a.avg)
      .slice(0, this.top)
      .map((r) => `| ${escape(r.title)} | ${r.runs} | ${formatMs(r.avg)} | ${formatMs(r.max)} |`);

    return [
      `### Slowest steps (top ${this.top}, by average)`,
      '',
      '| Step | Runs | Avg | Max |',
      '| --- | ---: | ---: | ---: |',
      ...rows,
      '',
    ];
  }

  private slowestTests(): string[] {
    const rows = [...this.finalResults.values()]
      .sort((a, b) => b.durationMs - a.durationMs)
      .slice(0, this.top)
      .map((t) => `| ${escape(t.title)} | ${t.project} | ${formatMs(t.durationMs)} |`);
    if (rows.length === 0) return [];

    return [
      `### Slowest tests (top ${this.top})`,
      '',
      '| Test | Project | Duration |',
      '| --- | --- | ---: |',
      ...rows,
      '',
    ];
  }

  private flakyTests(tests: TestCase[]): string[] {
    const flaky = tests.filter((t) => t.outcome() === 'flaky');
    if (flaky.length === 0) return [];
    return [
      '### Flaky (passed on retry)',
      '',
      ...flaky.map((t) => `- ${escape(this.finalResults.get(t)?.title ?? t.title)}`),
      '',
    ];
  }

  private failedTimelines(tests: TestCase[]): string[] {
    const failed = tests.filter((t) => t.outcome() === 'unexpected');
    const out: string[] = [];
    for (const test of failed) {
      const timing = this.finalResults.get(test);
      if (!timing) continue;
      out.push(`### ❌ ${escape(timing.title)} (${timing.project})`, '', '```text');
      for (const s of timing.steps) {
        const marker = s.failed ? '✗' : '✓';
        const offset = `+${formatMs(s.startMs)}`.padStart(8);
        out.push(
          `${offset}  ${'  '.repeat(s.depth)}${marker} ${s.title} (${formatMs(s.durationMs)})`,
        );
      }
      if (timing.error) out.push('', `error: ${timing.error}`);
      out.push('```', '');
    }
    return out;
  }
}

/** Flattens user-visible steps (test.step / @step) with their start offset and nesting depth. */
function collectSteps(steps: TestStep[], testStart: number, depth: number): StepTiming[] {
  const out: StepTiming[] = [];
  for (const step of steps) {
    if (step.category === 'test.step') {
      out.push({
        title: step.title,
        depth,
        startMs: step.startTime.getTime() - testStart,
        durationMs: step.duration,
        failed: !!step.error,
      });
      out.push(...collectSteps(step.steps, testStart, depth + 1));
    } else {
      // Hooks and fixtures can contain user steps too (e.g. sign-in inside a fixture).
      out.push(...collectSteps(step.steps, testStart, depth));
    }
  }
  return out;
}

function mean(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function formatMs(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`;
}

function escape(text: string): string {
  return text.replace(/\|/g, '\\|');
}
