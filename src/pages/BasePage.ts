import { expect, type Cookie, type Locator, type Page } from '@playwright/test';
import { env } from '../config/env';

export interface TypeOptions {
  /** Pause between keystrokes. Default 40 ms. */
  delayMs?: number;
  /** Click the field and assert focus before typing (iframes, custom widgets). */
  focusFirst?: boolean;
  /** Clear existing text first. Default true. */
  clear?: boolean;
  /** Value expected afterwards; defaults to the typed text, `false` skips the check. */
  expectedValue?: string | RegExp | false;
}

export interface GotoOptions {
  /** Query string parameters appended to the page path. */
  query?: Record<string, string | number | boolean>;
  hash?: string;
  waitUntil?: 'load' | 'domcontentloaded' | 'commit';
}

/**
 * Behaviour shared by every page object.
 * Subclasses declare `path` and a `readyIndicator`; everything else is inherited.
 * Deliberately does not wrap click/fill: Playwright's own API is already the right abstraction.
 */
export abstract class BasePage {
  protected abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  /** An element that is only visible once the page is usable. */
  protected abstract readyIndicator(): Locator;

  /**
   * Spinners and skeletons that mean "not interactive yet". Pages can override this.
   * Matches the accessible convention (aria-busy) plus common class/test-id names.
   */
  protected loadingIndicators(): Locator {
    return this.page.locator(
      '[aria-busy="true"], [data-loading="true"], [data-testid*="skeleton"], .skeleton, .spinner',
    );
  }

  async goto(options: GotoOptions = {}): Promise<this> {
    // 'domcontentloaded' + an explicit readiness check beats 'networkidle': live apps keep
    // sockets, polling and analytics open, so "network idle" is late or never comes.
    await this.page.goto(this.buildUrl(options), {
      waitUntil: options.waitUntil ?? 'domcontentloaded',
    });
    await this.waitForReady();
    return this;
  }

  /** Ready = the page's key element is visible AND no loader/skeleton is left on screen. */
  async waitForReady(): Promise<void> {
    const name = this.constructor.name;
    await expect(this.readyIndicator(), `${name} did not become ready`).toBeVisible({
      timeout: env.timeouts.navigation,
    });
    await expect(this.loadingIndicators(), `${name} still shows a loader`).toHaveCount(0, {
      timeout: env.timeouts.navigation,
    });
  }

  /**
   * For controls that render before the framework attaches their handlers (hydration):
   * the element is visible, but the first click does nothing. Instead of a fixed sleep,
   * click and check the OUTCOME, retrying with backoff until it happens.
   * Only for idempotent actions (opening a menu, toggling a panel), never "submit payment".
   */
  protected async clickUntil(
    target: Locator,
    outcome: Locator,
    timeout: number = env.timeouts.action,
  ): Promise<void> {
    await expect(async () => {
      await target.click();
      await expect(outcome).toBeVisible({ timeout: 1_000 });
    }, 'clicking did not lead to the expected result').toPass({
      timeout,
      intervals: [250, 500, 1_000],
    });
  }

  /**
   * Types key by key, like a person. Use when fill() is not enough: autocomplete/search
   * that reacts to keystrokes, masked inputs (phone, card, date) and fields inside iframes.
   */
  protected async typeLikeUser(field: Locator, text: string, options: TypeOptions = {}) {
    const { delayMs = 40, focusFirst = false, clear = true, expectedValue = text } = options;

    if (focusFirst) {
      // Some embedded/iframe inputs ignore keys until they are focused by a real click.
      await field.click();
      await expect(field, 'field did not take focus').toBeFocused();
    }
    if (clear) await field.clear();
    await field.pressSequentially(text, { delay: delayMs });

    // Masked inputs reformat what you type ("5551234567" -> "(555) 123-4567"), so the
    // expected value is configurable; pass false to skip the check.
    if (expectedValue !== false) await expect(field).toHaveValue(expectedValue);
  }

  /**
   * Clicks an element that a KNOWN, intentional overlay covers (e.g. a transparent touch
   * layer on mobile builds that forwards taps). Force-clicks only when the element on top
   * matches `overlaySelector`; any other blocker gets a normal click, so real bugs
   * (a modal, a sticky bar covering a button) still fail the test.
   */
  protected async clickThroughKnownOverlay(target: Locator, overlaySelector: string) {
    const coveredByKnownOverlay = await target.evaluate((el, selector) => {
      const box = el.getBoundingClientRect();
      const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return !!top && !el.contains(top) && top.matches(selector);
    }, overlaySelector);

    await target.click({ force: coveredByKnownOverlay });
  }

  /**
   * Boolean check for OPTIONAL UI only (a cookie banner, a one-time tip).
   * Never use it to decide whether a test passed: that is what expect() is for.
   */
  protected async isShownWithin(target: Locator, timeoutMs: number): Promise<boolean> {
    return target.waitFor({ state: 'visible', timeout: timeoutMs }).then(
      () => true,
      () => false,
    );
  }

  /** Compares the pathname only, so query strings and hashes never break it. */
  async expectOnPage(): Promise<void> {
    const expected = trimSlash(this.path);
    await expect(this.page, `expected to be on ${this.constructor.name} (${this.path})`).toHaveURL(
      (url) => trimSlash(url.pathname) === expected,
    );
  }

  /**
   * Reads every text of a list once it has rendered.
   * `allInnerTexts()` does not auto-wait, so it is gated on the n-th item being visible first;
   * otherwise a read right after navigation can return an empty array and pass silently.
   */
  protected async textsWhenRendered(items: Locator, minCount = 1): Promise<string[]> {
    await expect(
      items.nth(minCount - 1),
      `${this.constructor.name}: expected at least ${minCount} item(s) to render`,
    ).toBeVisible();
    return items.allInnerTexts();
  }

  /** Fills a field and proves the value stuck (catches inputs that reformat or reject text). */
  protected async fillAndVerify(field: Locator, value: string): Promise<void> {
    await field.fill(value);
    await expect(field).toHaveValue(value);
  }

  /** Reads a cookie that applies to the current URL only. */
  protected async cookie(name: string): Promise<Cookie | undefined> {
    const cookies = await this.page.context().cookies(this.page.url());
    return cookies.find((c) => c.name === name);
  }

  private buildUrl({ query, hash }: GotoOptions): string {
    const params = query
      ? `?${new URLSearchParams(Object.entries(query).map(([k, v]) => [k, String(v)]))}`
      : '';
    return `${this.path}${params}${hash ? `#${hash}` : ''}`;
  }
}

function trimSlash(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/, '') : path;
}
