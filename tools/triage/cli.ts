/**
 * Failure triage for a Playwright run.
 *
 *   npm run triage                      rules only (what CI runs)
 *   npm run triage -- --ai              plus a second opinion from Claude (local Claude Code CLI)
 *   npm run triage -- --ai --model opus --effort high   a stronger model for a hard case
 *   npm run triage -- --input <file>    another JSON report, e.g. tools/triage/examples/sample-results.json
 *
 * Writes test-results/triage.md and test-results/triage.json, prints the markdown, and adds it
 * to the GitHub Actions job summary when it runs in CI. Always exits 0: it explains failures,
 * the test run itself decides pass or fail.
 */
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { AI_DEFAULTS, askClaude, buildDigest, type Effort } from './ai';
import { classify, commonCauses } from './classify';
import { collectRecords, loadReport, summarise } from './report';
import { renderMarkdown, type TriageItem } from './render';

interface Options {
  input: string;
  outDir: string;
  ai: boolean;
  model: string;
  effort: Effort;
}

function parseArgs(argv: string[]): Options {
  const options: Options = {
    input: 'test-results/results.json',
    outDir: 'test-results',
    ai: false,
    ...AI_DEFAULTS,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--ai') options.ai = true;
    else if (arg === '--input') options.input = argv[++i];
    else if (arg === '--out-dir') options.outDir = argv[++i];
    else if (arg === '--model') options.model = argv[++i];
    else if (arg === '--effort') options.effort = argv[++i] as Effort;
    else throw new Error(`Unknown option: ${arg}`);
  }
  return options;
}

function main(): void {
  const options = parseArgs(process.argv.slice(2));
  if (!existsSync(options.input)) {
    console.log(`[triage] No report at ${options.input}. Run the tests first.`);
    return;
  }

  const report = loadReport(options.input);
  const records = collectRecords(report);
  const items: TriageItem[] = records.map((record) => ({ record, verdict: classify(record) }));

  let aiUsed = false;
  const toAsk = items.filter((i) => i.verdict.category !== 'known-issue');
  if (options.ai && toAsk.length) {
    console.log(
      `[triage] Asking Claude (${options.model}, ${options.effort} effort) about ${toAsk.length} failure(s)…`,
    );
    const opinions = askClaude(buildDigest(toAsk), options);
    if (opinions) {
      aiUsed = true;
      for (const item of items) item.ai = opinions.find((o) => o.id === item.record.id);
    }
  }

  const markdown = renderMarkdown(summarise(report), items, commonCauses(records), aiUsed);
  mkdirSync(options.outDir, { recursive: true });
  writeFileSync(path.join(options.outDir, 'triage.md'), markdown);
  writeFileSync(
    path.join(options.outDir, 'triage.json'),
    JSON.stringify(
      items.map(({ record, verdict, ai }) => ({
        id: record.id,
        title: record.title,
        location: record.location,
        ...verdict,
        ai,
      })),
      null,
      2,
    ) + '\n',
  );

  console.log(markdown);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
}

main();
