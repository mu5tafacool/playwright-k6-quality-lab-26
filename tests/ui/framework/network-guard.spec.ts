import type { Page } from '@playwright/test';
import { expect, tag, test } from '@/fixtures/baseTest';

/**
 * Self-tests for the network rules in baseTest: requests to other hosts are aborted by the
 * browser, so a test never waits on analytics, maps or fonts. They check how the request
 * ended, not whether the host answered, so they pass the same way with or without internet.
 */
const OTHER_HOST = 'https://example.com/';
/** Chromium's reason for a request a route aborted (it may add a suffix such as ".Inspector"). */
const BLOCKED = 'ERR_BLOCKED_BY_CLIENT';

/** Fires one request to another host and returns how it ended: 'finished' or the error text. */
async function outcomeOfThirdPartyRequest(page: Page): Promise<string> {
  const isProbe = (r: { url(): string }) => r.url() === OTHER_HOST;
  const outcome = Promise.race([
    page.waitForEvent('requestfinished', isProbe).then(() => 'finished'),
    page.waitForEvent('requestfailed', isProbe).then((r) => r.failure()?.errorText ?? 'failed'),
  ]);
  await page.evaluate((url) => fetch(url, { mode: 'no-cors' }).catch(() => undefined), OTHER_HOST);
  return outcome;
}

test.describe('Network guard', { tag: [tag.framework] }, () => {
  test('blocks requests to other hosts by default', async ({ page }) => {
    await page.goto('/');
    expect(await outcomeOfThirdPartyRequest(page)).toContain(BLOCKED);
  });

  test.describe('when a file turns it off', () => {
    test.use({ blockThirdParty: false });

    test('lets requests to other hosts through', async ({ page }) => {
      await page.goto('/');
      expect(await outcomeOfThirdPartyRequest(page)).not.toContain(BLOCKED);
    });
  });
});
