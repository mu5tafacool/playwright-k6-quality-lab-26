/**
 * Optional second opinion from Claude, through the local Claude Code CLI (`claude -p`).
 * It runs only with --ai, uses the owner's own Claude plan, and needs no API key in the repo.
 *
 * What is sent: test titles, file:line, the rule verdict and the first lines of each error,
 * after secrets are masked and absolute paths are removed. No traces, screenshots or videos.
 */
import { spawnSync } from 'node:child_process';
import { redact } from '../../src/utils/redact';
import type { Category, Verdict } from './classify';
import type { TestRecord } from './report';

export interface AiOpinion {
  id: string;
  category: Category;
  agreesWithRules: boolean;
  explanation: string;
}

const CATEGORIES: Category[] = [
  'environment',
  'flaky',
  'test-data',
  'test-code',
  'selector-or-ui-change',
  'product-bug',
  'known-issue-fixed',
  'known-issue',
  'needs-review',
];

const SCHEMA = {
  type: 'object',
  properties: {
    opinions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          category: { type: 'string', enum: CATEGORIES },
          agreesWithRules: { type: 'boolean' },
          explanation: { type: 'string' },
        },
        required: ['id', 'category', 'agreesWithRules', 'explanation'],
      },
    },
  },
  required: ['opinions'],
};

const INSTRUCTIONS = `You are a senior QA engineer triaging Playwright test failures for a demo pizza app.
For each failure you get the test, its location, every attempt's error, and a rule-based verdict.
Give your own category and say whether you agree with the rules. In "explanation", write one or
two short sentences a tester can act on: the most likely cause and what to check first.
Judge only from the evidence given; if it is not enough, choose "needs-review" and say what is missing.`;

const MAX_ERROR_LINES = 12;
// JSON bodies quoted inside error text, e.g. {"password":"..."}.
const SECRET_IN_TEXT = /("(?:password|token|secret)"\s*:\s*")[^"]*/gi;

function maskText(text: string): string {
  return text.replace(SECRET_IN_TEXT, '$1***');
}

export function buildDigest(items: { record: TestRecord; verdict: Verdict }[]): string {
  const failures = items.map(({ record, verdict }) => ({
    id: record.id,
    title: record.title,
    location: record.location,
    project: record.project,
    outcome: record.outcome,
    knownIssue: record.knownIssue,
    attempts: record.attempts.map((a) => ({
      retry: a.retry,
      status: a.status,
      error: maskText(a.message.split('\n').slice(0, MAX_ERROR_LINES).join('\n')),
      code: maskText(a.snippet),
    })),
    ruleVerdict: { category: verdict.category, reason: verdict.reason },
  }));
  return JSON.stringify(redact(failures), null, 2);
}

export type Effort = 'low' | 'medium' | 'high';

/**
 * Model and effort are pinned on purpose. Triage is short classification over a small digest,
 * so a mid-size model at medium effort is enough: it answers in seconds and costs little of the
 * owner's plan. 'sonnet' is the CLI alias for the latest Sonnet, so the script does not go stale
 * when a new version ships. Override per run with --model / --effort.
 */
export const AI_DEFAULTS = { model: 'sonnet', effort: 'medium' as Effort };

/** Returns one opinion per failure, or null (with a warning) if the CLI is missing or fails. */
export function askClaude(digest: string, { model, effort } = AI_DEFAULTS): AiOpinion[] | null {
  const args = [
    '-p',
    INSTRUCTIONS,
    '--output-format',
    'json',
    '--json-schema',
    JSON.stringify(SCHEMA),
    '--no-session-persistence',
    '--model',
    model,
    '--effort',
    effort,
  ];
  const run = spawnSync('claude', args, { input: digest, encoding: 'utf8', timeout: 180_000 });

  if (run.error) {
    console.warn(`[triage] AI pass skipped: ${run.error.message} (is Claude Code installed?)`);
    return null;
  }
  try {
    const envelope = JSON.parse(run.stdout) as {
      is_error?: boolean;
      structured_output?: unknown;
      result?: string;
    };
    if (envelope.is_error || run.status !== 0) {
      console.warn(`[triage] AI pass skipped: ${envelope.result ?? `exit code ${run.status}`}`);
      return null;
    }
    const payload = (envelope.structured_output ?? JSON.parse(envelope.result ?? '{}')) as {
      opinions?: AiOpinion[];
    };
    return payload.opinions ?? null;
  } catch {
    const detail = (run.stderr || run.stdout || `exit code ${run.status}`).trim().split('\n')[0];
    console.warn(`[triage] AI pass skipped: unexpected answer (${detail}).`);
    return null;
  }
}
