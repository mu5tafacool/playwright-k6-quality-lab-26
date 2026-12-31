/**
 * Command-line options of `npm run qa`, parsed and checked before anything runs.
 * Pure: no file system, no processes, so it is unit tested in tests/tools/run.spec.ts.
 */
import { parseArgs } from 'node:util';
import vocabulary from '../../tags.json';

export const SUITES = ['ui', 'api', 'tools', 'py', 'mobile', 'app', 'perf'] as const;
export type Suite = (typeof SUITES)[number];

/** `all` runs every test suite. Load tests (perf) only run when named. */
export const ALL_SUITES: readonly Suite[] = ['ui', 'api', 'tools', 'py', 'mobile', 'app'];

export const PERF_PROFILES = ['smoke', 'load', 'stress'] as const;
export type PerfProfile = (typeof PERF_PROFILES)[number];

export interface RunOptions {
  suites: Suite[];
  /** True when the suites came from `all`: a suite that cannot run is skipped, not an error. */
  fromAll: boolean;
  /** Each inner list is one --tag: any of its tags. Several --tag options must all match. */
  tags: string[][];
  skipTags: string[];
  grep?: string;
  file?: string;
  repeat?: number;
  workers?: number;
  /** Run mobile and app on an iOS simulator instead of Android. */
  ios: boolean;
  headed: boolean;
  debug: boolean;
  uiMode: boolean;
  changed: boolean;
  list: boolean;
  dry: boolean;
  profile: PerfProfile;
  help: boolean;
}

export class UsageError extends Error {}

export const TAG_NAMES = Object.keys(vocabulary.tags);

/** "@Known-Issue" → "known_issue": the form pytest markers and tags.json use. */
export function normaliseTag(raw: string): string {
  const name = raw.trim().replace(/^@/, '').replaceAll('-', '_').toLowerCase();
  if (!TAG_NAMES.includes(name)) {
    throw new UsageError(`Unknown tag "${raw}". Tags (tags.json): ${TAG_NAMES.join(', ')}`);
  }
  return name;
}

function positiveInt(name: string, value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) {
    throw new UsageError(`--${name} needs a whole number of 1 or more, got "${value}".`);
  }
  return number;
}

export function parseOptions(argv: string[]): RunOptions {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        tag: { type: 'string', short: 't', multiple: true },
        'skip-tag': { type: 'string', multiple: true },
        grep: { type: 'string', short: 'g' },
        file: { type: 'string', short: 'f' },
        repeat: { type: 'string', short: 'r' },
        workers: { type: 'string', short: 'w' },
        ios: { type: 'boolean' },
        headed: { type: 'boolean' },
        debug: { type: 'boolean' },
        'ui-mode': { type: 'boolean' },
        changed: { type: 'boolean' },
        list: { type: 'boolean' },
        dry: { type: 'boolean' },
        profile: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    throw new UsageError((error as Error).message);
  }
  const { values, positionals } = parsed;

  const named = positionals.map((s) => s.toLowerCase());
  const fromAll = named.includes('all') || named.length === 0;
  const unknown = named.filter((s) => s !== 'all' && !SUITES.includes(s as Suite));
  if (unknown.length > 0) {
    throw new UsageError(`Unknown suite "${unknown[0]}". Suites: all, ${SUITES.join(', ')}`);
  }
  const suites = fromAll
    ? [...ALL_SUITES, ...named.filter((s): s is Suite => s === 'perf')]
    : [...new Set(named as Suite[])];

  if (values.ios && !suites.some((s) => s === 'mobile' || s === 'app')) {
    throw new UsageError('--ios works only for mobile and app. Example: npm run qa -- app --ios');
  }

  const profile = values.profile ?? 'smoke';
  if (!PERF_PROFILES.includes(profile as PerfProfile)) {
    throw new UsageError(`Unknown --profile "${profile}". Profiles: ${PERF_PROFILES.join(', ')}`);
  }

  return {
    suites,
    fromAll,
    tags: (values.tag ?? []).map((group) => group.split(',').map(normaliseTag)),
    skipTags: (values['skip-tag'] ?? []).flatMap((group) => group.split(',').map(normaliseTag)),
    grep: values.grep?.trim() || undefined,
    file: values.file?.trim() || undefined,
    repeat: positiveInt('repeat', values.repeat),
    workers: positiveInt('workers', values.workers),
    ios: values.ios ?? false,
    headed: values.headed ?? false,
    debug: values.debug ?? false,
    uiMode: values['ui-mode'] ?? false,
    changed: values.changed ?? false,
    list: values.list ?? false,
    dry: values.dry ?? false,
    profile: profile as PerfProfile,
    help: values.help ?? false,
  };
}
