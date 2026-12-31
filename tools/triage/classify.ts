/**
 * Rule-based triage: puts every failure into one category, with the reason and a next step.
 * Deterministic and free, so it runs on every CI build. The optional AI pass (ai.ts) only adds
 * a second opinion on top of this; it never replaces it.
 */
import type { TestRecord } from './report';

export type Category =
  | 'environment'
  | 'flaky'
  | 'test-data'
  | 'test-code'
  | 'selector-or-ui-change'
  | 'product-bug'
  | 'known-issue-fixed'
  | 'known-issue'
  | 'needs-review';

export interface Verdict {
  category: Category;
  confidence: 'high' | 'medium' | 'low';
  reason: string;
  nextStep: string;
}

interface Rule {
  category: Category;
  confidence: Verdict['confidence'];
  pattern: RegExp;
  reason: string;
  nextStep: string;
}

/** Checked in order against the error of the last attempt. First match wins. */
const MESSAGE_RULES: Rule[] = [
  {
    category: 'environment',
    confidence: 'high',
    pattern:
      /ECONNREFUSED|ECONNRESET|ENOTFOUND|EAI_AGAIN|socket hang up|net::ERR_(CONNECTION|NAME|INTERNET)|Executable doesn't exist|browserType\.launch/i,
    reason: 'The app, a service or the browser could not be reached.',
    nextStep: 'Check that QuickPizza is running (`npm run app:up`) and the browsers are installed.',
  },
  {
    category: 'environment',
    confidence: 'medium',
    pattern: /\b(502|503|504)\b/,
    reason: 'A gateway or service-unavailable status: usually infrastructure, not the feature.',
    nextStep:
      'Re-run once the service is healthy; open a bug only if it repeats on a healthy stack.',
  },
  {
    // Before the text rules below: axe's own messages contain words such as "duplicate".
    category: 'product-bug',
    confidence: 'high',
    pattern: /accessibility violations on /,
    reason: 'axe found a WCAG A or AA rule that this screen breaks.',
    nextStep:
      'Open an app bug, leave the rule out for that screen and add a known-issue test for it.',
  },
  {
    category: 'test-data',
    confidence: 'high',
    pattern: /already (taken|exists)|duplicate|\b409\b|ENOENT.*\.auth/i,
    reason: 'The data the test relies on already exists or is missing.',
    nextStep: 'Create unique data per test (`buildUser()`), or re-run the setup project.',
  },
  {
    category: 'test-code',
    confidence: 'high',
    pattern: /^(TypeError|ReferenceError|SyntaxError|RangeError)\b/m,
    reason: 'A JavaScript error in test or framework code, not an assertion.',
    nextStep: 'Fix the code at the reported line; the app was not checked at all.',
  },
  {
    category: 'test-code',
    confidence: 'high',
    pattern: /strict mode violation/i,
    reason: 'The locator matches more than one element.',
    nextStep: 'Make the locator in the page object more specific.',
  },
  {
    category: 'selector-or-ui-change',
    confidence: 'medium',
    pattern: /(locator\.\w+|waitFor\w*): Timeout \d+ms exceeded[\s\S]*waiting for (get|locator)/i,
    reason:
      'An element never appeared: the UI changed, the locator is outdated, or the page broke.',
    nextStep: 'Open the trace and screenshot; update the page object or report a UI bug.',
  },
  {
    category: 'product-bug',
    confidence: 'medium',
    pattern: /expect\(|Expected[:\s]/,
    reason:
      'An assertion fails the same way on every attempt, so the app answer is stable but wrong.',
    nextStep:
      'Reproduce by hand; if the expectation is right, open an app bug and mark the test with test.fail().',
  },
];

function signature(message: string): string {
  return (message.split('\n').find((line) => line.trim()) ?? '')
    .replace(/\d+/g, 'N')
    .replace(/(["'`]).*?\1/g, '"…"')
    .slice(0, 160);
}

/** Same error on every failed attempt means a stable failure; different errors point to flakiness. */
function sameErrorEachTime(record: TestRecord): boolean {
  const failed = record.attempts.filter((a) => a.status !== 'passed');
  return new Set(failed.map((a) => signature(a.message))).size <= 1;
}

export function classify(record: TestRecord): Verdict {
  const issue = record.knownIssue ?? 'the linked issue';

  if (record.expectedStatus === 'failed' && record.outcome === 'unexpected') {
    return {
      category: 'known-issue-fixed',
      confidence: 'high',
      reason: `Marked test.fail() for ${issue}, but it passed.`,
      nextStep: `Check whether ${issue} is fixed; if so remove test.fail() and close the issue.`,
    };
  }
  if (record.expectedStatus === 'failed') {
    return {
      category: 'known-issue',
      confidence: 'high',
      reason: `Known app bug ${issue} still reproduces.`,
      nextStep: 'Nothing to do now; keep tracking the issue.',
    };
  }

  const last = [...record.attempts].reverse().find((a) => a.status !== 'passed');
  const message = last?.message ?? '';

  // Environment problems explain a failure even if a retry got lucky, so check them first.
  const environment = MESSAGE_RULES.find(
    (r) => r.category === 'environment' && r.pattern.test(message),
  );
  if (environment) return pick(environment);

  if (record.outcome === 'flaky') {
    return {
      category: 'flaky',
      confidence: 'high',
      reason: 'Failed, then passed on retry with no code change.',
      nextStep:
        'Run `--repeat-each=10` on this test; look for a missing wait on a visible outcome.',
    };
  }
  if (!sameErrorEachTime(record)) {
    return {
      category: 'flaky',
      confidence: 'medium',
      reason: 'Each attempt failed with a different error.',
      nextStep: 'Run `--repeat-each=10` and compare traces; the timing differs between runs.',
    };
  }
  if (last?.status === 'timedOut') {
    return {
      category: 'needs-review',
      confidence: 'low',
      reason: 'The whole test timed out on every attempt.',
      nextStep: 'Open the trace to see which step hung.',
    };
  }

  const rule = MESSAGE_RULES.find((r) => r.pattern.test(message));
  if (rule) return pick(rule);

  return {
    category: 'needs-review',
    confidence: 'low',
    reason: 'No rule matched this error.',
    nextStep: 'Read the error and trace; add a rule here if the pattern is common.',
  };
}

function pick(rule: Rule): Verdict {
  const { category, confidence, reason, nextStep } = rule;
  return { category, confidence, reason, nextStep };
}

export interface CommonCause {
  signature: string;
  ids: string[];
}

/** Failures that share one error line usually share one cause: fix it once. */
export function commonCauses(records: TestRecord[]): CommonCause[] {
  const groups = new Map<string, string[]>();
  for (const record of records) {
    const last = [...record.attempts].reverse().find((a) => a.status !== 'passed');
    if (!last?.message || record.expectedStatus === 'failed') continue;
    const key = signature(last.message);
    groups.set(key, [...(groups.get(key) ?? []), record.id]);
  }
  return [...groups.entries()]
    .filter(([, ids]) => ids.length > 1)
    .map(([sig, ids]) => ({ signature: sig, ids }));
}
