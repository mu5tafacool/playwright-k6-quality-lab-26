// Unit tests for `npm run qa` (tools/run): options → runner commands. No app or device needed.
import { expect, test } from '@playwright/test';
import { tag } from '../../src/config/tags';
import vocabulary from '../../tags.json';
import { parseOptions, UsageError } from '../../tools/run/options';
import {
  buildPlan,
  markerExpression,
  nameExpression,
  titleFilter,
  type SuiteFiles,
} from '../../tools/run/plan';

const files: SuiteFiles = {
  ui: ['tests/ui/guest/home.spec.ts', 'tests/ui/user/ratings.spec.ts'],
  api: ['tests/api/pizza.spec.ts', 'tests/api/ratings.spec.ts'],
  tools: ['tests/tools/triage.spec.ts'],
  py: ['api-python/tests/test_pizza.py', 'api-python/tests/test_ratings.py'],
  mobile: ['mobile/tests/cart.e2e.ts', 'mobile/tests/checkout.e2e.ts'],
  app: ['mobile/tests/quickpizza/login.e2e.ts', 'mobile/tests/quickpizza/rating.e2e.ts'],
  perf: [],
};

const plan = (args: string) => buildPlan(parseOptions(args.split(' ').filter(Boolean)), files);
const command = (args: string) => plan(args).steps.map((s) => [s.command, ...s.args].join(' '));

/** The filter as Playwright and Mocha apply it: case-insensitive, on title plus tags. */
const selects = (args: string, title: string) =>
  new RegExp(titleFilter(parseOptions(args.split(' ')))!, 'i').test(title);

test.describe('qa: tag list', { tag: [tag.framework] }, () => {
  test('every tag has a known group, a description and a pytest-safe name', () => {
    for (const [name, info] of Object.entries(vocabulary.tags)) {
      expect.soft(name, name).toMatch(/^[a-z][a-z0-9_]*$/);
      expect.soft(['level', 'risk', 'status', 'area', 'scenario'], name).toContain(info.group);
      expect.soft(info.description.length, name).toBeGreaterThan(10);
    }
  });
});

test.describe('qa: options', { tag: [tag.framework] }, () => {
  test('no suite means all suites except load tests', () => {
    expect(parseOptions([]).suites).toEqual(['ui', 'api', 'tools', 'py', 'mobile', 'app']);
    expect(parseOptions([]).fromAll).toBe(true);
  });

  test('tags are accepted with or without the leading at sign, in any case, with - or _', () => {
    expect(parseOptions(['--tag', '@Known-Issue']).tags).toEqual([['known_issue']]);
  });

  test('a comma means OR, a second --tag means AND', () => {
    expect(parseOptions(['-t', 'smoke,security', '-t', 'auth']).tags).toEqual([
      ['smoke', 'security'],
      ['auth'],
    ]);
  });

  for (const args of [['--tag', 'smok'], ['nope'], ['--repeat', '0'], ['--profile', 'soak']]) {
    test(`"${args.join(' ')}" is refused before anything runs`, () => {
      expect(() => parseOptions(args)).toThrow(UsageError);
    });
  }
});

test.describe('qa: selection by title and tags', { tag: [tag.framework] }, () => {
  const order = 'Checkout places an order @smoke @payment';
  const bug = 'Checkout masks the card @known_issue @payment @security';

  test('--tag selects tests that carry the tag', () => {
    expect(selects('--tag smoke', order)).toBe(true);
    expect(selects('--tag smoke', bug)).toBe(false);
  });

  test('--tag matches whole tag names only', () => {
    expect(selects('--tag login', 'Users signs in @login')).toBe(true);
    expect(selects('--tag login', 'a future tag @login_sso')).toBe(false);
  });

  test('--skip-tag removes tests even when another filter selects them', () => {
    expect(selects('--tag payment --skip-tag known_issue', order)).toBe(true);
    expect(selects('--tag payment --skip-tag known_issue', bug)).toBe(false);
  });

  test('--grep is plain text, case-insensitive, combined with tags', () => {
    expect(selects('--grep PLACES --tag smoke', order)).toBe(true);
    expect(selects('--grep places --tag security', order)).toBe(false);
    expect(selects('--grep (card)', 'text with (card) in it')).toBe(true);
  });

  test('pytest gets the same selection as a marker expression and a name filter', () => {
    const o = parseOptions(['-t', 'smoke,security', '-t', 'auth', '--skip-tag', 'known_issue']);
    expect(markerExpression(o)).toBe('(smoke or security) and auth and not known_issue');
    expect(nameExpression('never returns meat!')).toBe('never_returns_meat');
  });
});

test.describe('qa: commands per runner', { tag: [tag.framework] }, () => {
  test('ui, api and tools share one Playwright run and one report', () => {
    expect(plan('ui api tools').steps).toHaveLength(1);
    expect(command('ui api')[0]).toBe(
      'npx playwright test --project=ui --project=ui-signed-in --project=mobile-web --project=api',
    );
  });

  test('--file picks matching files in every suite and skips the rest of `all`', () => {
    const { steps, skipped } = plan('all --file ratings');
    expect(steps.map((s) => s.runner)).toEqual(['Playwright', 'pytest']);
    expect(steps[0].args).toEqual(
      expect.arrayContaining(['tests/ui/user/ratings.spec.ts', 'tests/api/ratings.spec.ts']),
    );
    expect(steps[1].args).toContain('tests/test_ratings.py');
    expect(skipped.map((s) => s.suite)).toEqual(['tools', 'mobile', 'app']);
  });

  test('a named suite that cannot run is an error, listing what exists', () => {
    expect(() => plan('mobile --file login')).toThrow(/Files: cart.e2e.ts, checkout.e2e.ts/);
    expect(() => plan('mobile --list')).toThrow(UsageError);
    expect(() => plan('perf --tag smoke')).toThrow(/only --profile/);
  });

  test('--repeat maps to each runner and names every mobile spec', () => {
    expect(command('ui --repeat 5')[0]).toContain('--repeat-each=5');
    expect(command('py --repeat 5')[0]).toContain('--count 5');
    expect(command('mobile --repeat 2')[0]).toBe(
      'npx wdio run config/wdio.android.conf.ts --spec tests/cart.e2e.ts --spec tests/checkout.e2e.ts --repeat 2',
    );
  });

  test('app runs the tests of our own app with its own config', () => {
    expect(command('app --file login')[0]).toBe(
      'npx wdio run config/wdio.quickpizza.android.conf.ts --spec tests/quickpizza/login.e2e.ts',
    );
    expect(plan('mobile app').steps.map((s) => s.suites)).toEqual([['mobile'], ['app']]);
    expect(() => plan('app --list')).toThrow(UsageError);
  });

  test('only our own app needs a build and QuickPizza next to the device', () => {
    expect(plan('mobile').steps[0]!.needs).toEqual(['device']);
    expect(plan('app').steps[0]!.needs).toEqual(['device', 'apk', 'quickpizza']);
  });

  test('--ios runs both apps on a simulator, with the same selection as on Android', () => {
    expect(command('mobile --ios --file cart')[0]).toBe(
      'npx wdio run config/wdio.ios.conf.ts --spec tests/cart.e2e.ts',
    );
    expect(command('app --ios')[0]).toBe('npx wdio run config/wdio.quickpizza.ios.conf.ts');
    expect(plan('mobile --ios').steps[0]!.needs).toEqual(['simulator']);
    expect(plan('app --ios').steps[0]!.needs).toEqual(['simulator', 'ios-app', 'quickpizza']);
  });

  test('--ios changes only the mobile suites and is refused without one', () => {
    const others = (args: string) => command(args).filter((line) => !line.includes('wdio'));
    expect(others('all --ios')).toEqual(others('all'));
    expect(() => plan('api --ios')).toThrow(/only for mobile and app/);
  });

  test('mobile gets the tag filter as a case-insensitive Mocha grep', () => {
    expect(plan('mobile --tag smoke').steps[0].args).toEqual(
      expect.arrayContaining(['--mochaOpts.grep', '/^(?=.*(?:@smoke)(?!\\w))/i']),
    );
  });

  test('in a run of several suites, a suite with no matching test does not fail it', () => {
    expect(plan('all --tag cart').steps[0].args).toContain('--pass-with-no-tests');
    expect(plan('ui --tag cart').steps[0].args).not.toContain('--pass-with-no-tests');
  });

  test('only ui needs a browser; api needs just QuickPizza; tools needs nothing', () => {
    expect(plan('ui').steps[0]!.needs).toEqual(['browser', 'quickpizza']);
    expect(plan('api').steps[0]!.needs).toEqual(['quickpizza']);
    expect(plan('tools').steps[0]!.needs).toEqual([]);
    expect(plan('api tools').steps[0]!.needs).toEqual(['quickpizza']);
  });

  test('--list needs neither QuickPizza nor a device', () => {
    expect(plan('ui api py --list').steps.flatMap((s) => s.needs)).toEqual(['uv']);
  });

  test('perf runs the chosen k6 profile against QuickPizza', () => {
    const [step] = plan('perf --profile stress').steps;
    expect([step.command, ...step.args].join(' ')).toBe('k6 run perf/stress.js');
    expect(step.needs).toEqual(['k6', 'quickpizza']);
  });
});
