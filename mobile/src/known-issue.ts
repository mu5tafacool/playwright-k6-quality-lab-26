// Mocha twin of Playwright's test.fail() and pytest's xfail(strict=True).
// The test must fail on an assertion while the app bug exists. Once the bug is fixed the body
// passes, and the test fails with a message to remove the marker, so a fix is never missed.
// Errors that are not assertion failures (a crash, a missing element) still fail the test.

const isAssertionFailure = (error: unknown): boolean =>
  error instanceof Error && 'matcherResult' in error;

export function knownIssue(title: string, issue: string, body: () => Promise<void>): void {
  it(`${title} [known issue: ${issue}]`, async () => {
    try {
      await body();
    } catch (error) {
      if (isAssertionFailure(error)) return;
      throw error;
    }
    throw new Error(`Known issue no longer reproduces (${issue}). Remove the knownIssue marker.`);
  });
}
