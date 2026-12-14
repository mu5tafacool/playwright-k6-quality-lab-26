/**
 * Test tags for the Playwright suites, built from the shared list in tags.json.
 *
 *   test('a rating is saved', { tag: [tag.smoke] }, async () => { ... });
 *   test.describe('Ratings', { tag: tag.ratings }, () => { ... });
 *
 * `tag.smok` is a compile error, so a typo can never create a tag that no filter selects.
 */
import type { TestDetails } from '@playwright/test';
import vocabulary from '../../tags.json';

export type TagName = keyof typeof vocabulary.tags;
export type Tag = `@${TagName}`;

export const tag = Object.fromEntries(
  Object.keys(vocabulary.tags).map((name) => [name, `@${name}`]),
) as { readonly [N in TagName]: `@${N}` };

/**
 * Details for a test that documents an open app bug. Use with `test.fail(...)`, so the run stays
 * green while the bug exists and the test fails once the app is fixed:
 *
 *   test.fail('title', knownIssue(3, 'responds 500; expected 4xx', tag.validation), async () => {});
 */
export function knownIssue(issue: number, bug: string, ...tags: Tag[]): TestDetails {
  return {
    tag: [tag.known_issue, ...tags],
    annotation: { type: 'known issue', description: `${bug} (GitHub issue #${issue})` },
  };
}
