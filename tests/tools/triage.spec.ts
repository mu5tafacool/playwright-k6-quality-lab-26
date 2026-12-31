// Unit tests for the failure triage in tools/triage. No app or browser needed.
// The sample report is real Playwright output from a demo run with one failure of each kind.
import { expect, test } from '@playwright/test';
import { tag } from '../../src/config/tags';
import { buildDigest } from '../../tools/triage/ai';
import { classify, commonCauses, type Category } from '../../tools/triage/classify';
import { renderMarkdown } from '../../tools/triage/render';
import { collectRecords, loadReport, summarise, type TestRecord } from '../../tools/triage/report';

const sample = loadReport('tools/triage/examples/sample-results.json');
const records = collectRecords(sample);
const byTitle = (title: string) => records.find((r) => r.title === title)!;

test.describe('Triage rules', { tag: [tag.framework] }, () => {
  const expected: [string, Category][] = [
    ['catalog: tools list loads', 'environment'],
    ['home: recommendation appears', 'flaky'],
    ['users: register a fixed user', 'test-data'],
    ['users: helper crashes', 'test-code'],
    ['home: open the deals page', 'selector-or-ui-change'],
    ['ratings: listing ratings needs no sign-in', 'product-bug'],
    ['pizza: a fixed known issue', 'known-issue-fixed'],
    ['pizza: all tools excluded returns a client error', 'known-issue'],
  ];

  for (const [title, category] of expected) {
    test(`"${title}" is classified as ${category}`, () => {
      expect(classify(byTitle(title)).category).toBe(category);
    });
  }

  test('passing tests are left out of the triage', () => {
    expect(records.map((r) => r.title)).not.toContain('users: whoami passes');
  });

  test('an environment error wins even when a retry passed', () => {
    const record: TestRecord = {
      ...byTitle('home: recommendation appears'),
      attempts: [
        {
          retry: 0,
          status: 'failed',
          durationMs: 5,
          message: 'connect ECONNREFUSED 127.0.0.1:3333',
          snippet: '',
        },
        { retry: 1, status: 'passed', durationMs: 5, message: '', snippet: '' },
      ],
    };
    expect(classify(record).category).toBe('environment');
  });

  test('an accessibility violation is an app bug, whatever words axe uses', () => {
    const record: TestRecord = {
      ...byTitle('ratings: listing ratings needs no sign-in'),
      attempts: [
        {
          retry: 0,
          status: 'failed',
          durationMs: 5,
          message:
            'Error: accessibility violations on http://localhost:3333/:\n' +
            'duplicate-id-aria (critical): IDs used in ARIA and labels must be unique',
          snippet: '',
        },
      ],
    };
    expect(classify(record).category).toBe('product-bug');
  });

  test('different errors on each attempt count as flaky', () => {
    const record: TestRecord = {
      ...byTitle('ratings: listing ratings needs no sign-in'),
      attempts: [
        {
          retry: 0,
          status: 'failed',
          durationMs: 5,
          message: 'Error: Expected: 200 Received: 401',
          snippet: '',
        },
        {
          retry: 1,
          status: 'failed',
          durationMs: 5,
          message: 'TimeoutError: page.goto: Timeout',
          snippet: '',
        },
      ],
    };
    expect(classify(record).category).toBe('flaky');
  });
});

test.describe('Triage report', { tag: [tag.framework] }, () => {
  test('failures with the same error are grouped as one shared cause', () => {
    const causes = commonCauses(records);
    const shared = causes.map((c) => c.ids.map((id) => records.find((r) => r.id === id)!.title));

    expect(shared).toContainEqual(['catalog: tools list loads', 'catalog: doughs list loads']);
  });

  test('the markdown lists actionable failures and known issues separately', () => {
    const items = records.map((record) => ({ record, verdict: classify(record) }));
    const markdown = renderMarkdown(summarise(sample), items, commonCauses(records), false);

    expect(markdown).toContain('Run: 2 passed, 7 failed, 1 flaky, 0 skipped.');
    expect(markdown).toContain('| 🔌 Environment | 2 |');
    expect(markdown).toMatch(
      /### Known issues still reproducing\n\n- pizza: all tools excluded.*: #3/,
    );
    expect(markdown).not.toContain('Most failures are environment problems');
  });

  test('a run that is mostly environment failures says so first', () => {
    const env = byTitle('catalog: tools list loads');
    const items = [
      env,
      byTitle('catalog: doughs list loads'),
      byTitle('users: helper crashes'),
    ].map((record) => ({ record, verdict: classify(record) }));
    const markdown = renderMarkdown(summarise(sample), items, [], false);

    expect(markdown).toContain('Most failures are environment problems');
  });

  test('a clean run reports no failures', () => {
    const markdown = renderMarkdown({ passed: 42, failed: 0, flaky: 0, skipped: 0 }, [], [], false);

    expect(markdown).toContain('No failures to triage.');
  });
});

test.describe('AI digest', { tag: [tag.framework] }, () => {
  test('masks secrets before anything leaves the machine', () => {
    const record: TestRecord = {
      ...byTitle('users: register a fixed user'),
      attempts: [
        {
          retry: 0,
          status: 'failed',
          durationMs: 5,
          message:
            'Error: {"username":"qa","password":"hunter2-secret"}\nAuthorization: Token abcdef1234567890',
          snippet: '',
        },
      ],
    };
    const digest = buildDigest([{ record, verdict: classify(record) }]);

    expect(digest).not.toContain('hunter2-secret');
    expect(digest).not.toContain('abcdef1234567890');
    expect(digest).toContain('"password\\":\\"***');
  });
});
