import type { AiOpinion } from './ai';
import type { Category, CommonCause, Verdict } from './classify';
import type { RunSummary, TestRecord } from './report';

export interface TriageItem {
  record: TestRecord;
  verdict: Verdict;
  ai?: AiOpinion;
}

const LABEL: Record<Category, string> = {
  environment: '🔌 Environment',
  flaky: '🎲 Flaky',
  'test-data': '🗃️ Test data',
  'test-code': '🧩 Test code',
  'selector-or-ui-change': '🔎 Selector or UI change',
  'product-bug': '🐞 Product bug (candidate)',
  'known-issue-fixed': '✅ Known issue fixed?',
  'known-issue': '📌 Known issue',
  'needs-review': '❓ Needs review',
};

/** Most actionable first: a broken environment hides everything else. */
const ORDER: Category[] = [
  'environment',
  'product-bug',
  'known-issue-fixed',
  'selector-or-ui-change',
  'test-code',
  'test-data',
  'flaky',
  'needs-review',
  'known-issue',
];

const cell = (text: string) => text.replace(/\|/g, '\\|').replace(/\n+/g, ' ');

/** First error line, plus the Expected/Received lines of an assertion when there are any. */
function errorGist(record: TestRecord): string {
  const last = [...record.attempts].reverse().find((a) => a.status !== 'passed');
  const lines = (last?.message ?? '').split('\n').map((l) => l.trim());
  const first = lines.find(Boolean) ?? '';
  const values = lines.filter((l) => /^(Expected|Received)\b/.test(l));
  return [first, ...values].join(' · ').slice(0, 180);
}

export function renderMarkdown(
  summary: RunSummary,
  items: TriageItem[],
  causes: CommonCause[],
  aiUsed: boolean,
): string {
  const lines: string[] = ['## Failure triage', ''];
  lines.push(
    `Run: ${summary.passed} passed, ${summary.failed} failed, ${summary.flaky} flaky, ${summary.skipped} skipped.`,
    '',
  );

  const actionable = items.filter((i) => i.verdict.category !== 'known-issue');
  if (items.length === 0 || actionable.length === 0) {
    lines.push('No failures to triage. 🎉');
    if (items.length) lines.push('', ...knownIssueLines(items));
    return lines.join('\n') + '\n';
  }

  const envShare = actionable.filter((i) => i.verdict.category === 'environment').length;
  if (actionable.length >= 3 && envShare / actionable.length >= 0.6) {
    lines.push(
      '> **Most failures are environment problems.** Fix the environment and re-run before',
      '> looking at single tests.',
      '',
    );
  }

  lines.push('| Category | Count |', '| --- | ---: |');
  for (const category of ORDER) {
    const count = items.filter((i) => i.verdict.category === category).length;
    if (count) lines.push(`| ${LABEL[category]} | ${count} |`);
  }
  lines.push('');

  if (causes.length) {
    lines.push('### Shared causes', '');
    for (const cause of causes) {
      lines.push(`- ${cause.ids.join(', ')} fail with: \`${cell(cause.signature)}\``);
    }
    lines.push('');
  }

  lines.push('### Failures', '');
  const header = aiUsed
    ? '| ID | Test | Category | Why | Next step | AI opinion |\n| --- | --- | --- | --- | --- | --- |'
    : '| ID | Test | Category | Why | Next step |\n| --- | --- | --- | --- | --- |';
  lines.push(header);

  const sorted = [...actionable].sort(
    (a, b) => ORDER.indexOf(a.verdict.category) - ORDER.indexOf(b.verdict.category),
  );
  for (const { record, verdict, ai } of sorted) {
    const test = `${cell(record.title)}<br>\`${record.location}\` (${record.project || 'default'})`;
    const gist = errorGist(record);
    const why = gist ? `${cell(verdict.reason)}<br><sub>${cell(gist)}</sub>` : cell(verdict.reason);
    const row = [
      record.id,
      test,
      `${LABEL[verdict.category]} (${verdict.confidence})`,
      why,
      cell(verdict.nextStep),
    ];
    if (aiUsed) {
      row.push(
        ai
          ? `${ai.agreesWithRules ? 'Agrees' : `Suggests ${LABEL[ai.category]}`}: ${cell(ai.explanation)}`
          : '—',
      );
    }
    lines.push(`| ${row.join(' | ')} |`);
  }
  lines.push('');

  const known = knownIssueLines(items);
  if (known.length) lines.push(...known);

  lines.push(
    '',
    aiUsed
      ? '<sub>Categories come from rules in `tools/triage/classify.ts`; the AI column is a second opinion from Claude.</sub>'
      : '<sub>Categories come from rules in `tools/triage/classify.ts`. Run `npm run triage -- --ai` locally for a second opinion from Claude.</sub>',
  );
  return lines.join('\n') + '\n';
}

function knownIssueLines(items: TriageItem[]): string[] {
  const known = items.filter((i) => i.verdict.category === 'known-issue');
  if (!known.length) return [];
  return [
    '### Known issues still reproducing',
    '',
    ...known.map((i) => `- ${i.record.title} (\`${i.record.location}\`): ${i.record.knownIssue}`),
    '',
  ];
}
