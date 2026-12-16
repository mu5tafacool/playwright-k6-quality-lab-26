// Shared behaviour for every screen object. Screens describe what a user can do; this class holds
// the "how" (waiting, scrolling, typing, reading text), so a fix here fixes every screen at once.
import { $, $$ } from '@wdio/globals';

import { scrollableArea } from '../selectors.ts';

export abstract class BaseScreen {
  /**
   * A locator that is only on this screen and sits at its top, so it is visible without scrolling
   * on any screen size. Proves the screen is shown.
   */
  protected abstract readonly trait: string;

  /** Where this screen scrolls. Most screens scroll their content; a list can name itself. */
  protected readonly scrollArea: string = scrollableArea();

  /** Waits for the screen; `timeout` overrides the default wait (for example, the app's cold start). */
  async waitUntilShown(timeout?: number): Promise<this> {
    await $(this.trait).waitForDisplayed({ timeout });
    return this;
  }

  async isShown(): Promise<boolean> {
    return $(this.trait).isDisplayed();
  }

  protected async tap(locator: string): Promise<void> {
    await (await this.inView(locator)).click();
  }

  protected async fill(locator: string, value: string): Promise<void> {
    const field = await this.inView(locator);
    await field.clearValue();
    await field.setValue(value);
  }

  /**
   * True when the element is on the screen, after scrolling to it if needed.
   * Fast when the answer is true. A false answer costs a full scroll both ways (up to 12 swipes),
   * because a native app cannot prove an element is absent without looking everywhere. To check
   * that something is gone, assert on what is shown instead (the Log In item, an error message).
   */
  protected async isPresent(locator: string): Promise<boolean> {
    try {
      await this.inView(locator);
      return true;
    } catch {
      return false;
    }
  }

  protected async textOf(locator: string): Promise<string> {
    return (await this.inView(locator)).getText();
  }

  /** Texts of all matching elements on the visible part of the screen; empty when none. */
  protected async textsOf(locator: string): Promise<string[]> {
    return $$(locator).map((element) => element.getText());
  }

  /**
   * The element, scrolled into view first when it is off the visible part of the screen.
   * Native apps only report what is on screen, so on a small phone a button at the bottom of a
   * form "does not exist" until the user scrolls to it, exactly like for a real user.
   * Looks further down first, then back up (an error message above an already scrolled form).
   */
  private async inView(locator: string): Promise<WebdriverIO.Element> {
    const element = await $(locator);
    if (await element.isDisplayed()) return element;
    try {
      await this.scrollTo(element, 'up');
    } catch {
      await this.scrollTo(element, 'down');
    }
    return element;
  }

  /** "up" swipes the content up to reveal what is below; "down" reveals what is above. */
  private async scrollTo(element: WebdriverIO.Element, direction: 'up' | 'down'): Promise<void> {
    // Short swipes (half the area) in the middle of the screen: a long swipe starts at the bottom
    // edge, where Android reads it as the "go home" gesture and leaves the app.
    await element.scrollIntoView({
      scrollableElement: await $(this.scrollArea),
      direction,
      percent: 0.5,
      maxScrolls: 6,
    });
  }
}
