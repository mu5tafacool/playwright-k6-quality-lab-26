// Mocha twin of Playwright's test.fail() and pytest's xfail(strict=True).
// The test must fail on an assertion while the app bug exists. Once the bug is fixed the body
// passes, and the test fails with a message to remove the marker, so a fix is never missed.
// Errors that are not assertion failures (a crash, a missing element) still fail the test.
import { currentPlatform } from './platform.ts';
import type { Platform } from './app-files.ts';
import { tag, tagged, type Tag } from './tags.ts';

export interface KnownBug {
  /** GitHub issue number in this repo that describes the bug. */
  issue: number;
  /** What the app does wrong, in a few words. */
  bug: string;
  /** The only platform with the bug. The other one runs the test as a normal check. */
  on?: Platform;
  /** Extra tags; @known_issue is always added. */
  tags?: Tag[];
}

const isAssertionFailure = (error: unknown): boolean =>
  error instanceof Error && 'matcherResult' in error;

export function knownIssue(title: string, known: KnownBug, body: () => Promise<void>): void {
  if (known.on && known.on !== currentPlatform) {
    it(tagged(title, ...(known.tags ?? [])), body);
    return;
  }
  const label = `${title} [known issue #${known.issue}: ${known.bug}]`;
  it(tagged(label, tag.known_issue, ...(known.tags ?? [])), async () => {
    try {
      await body();
    } catch (error) {
      if (isAssertionFailure(error)) return;
      throw error;
    }
    throw new Error(
      `Known issue #${known.issue} no longer reproduces (${known.bug}). Remove the knownIssue marker.`,
    );
  });
}
