// Shared behaviour for every screen object. Screens describe what a user can do; this class holds
// the "how" (waiting, scrolling, typing, reading text), so a fix here fixes every screen at once.
import { $, $$, browser } from '@wdio/globals';

import { isIOS } from '../platform.ts';
import { a11y, iosPredicate, scrollableArea } from '../selectors.ts';

export abstract class BaseScreen {
  /**
   * A locator that is only on this screen and sits at its top, so it is visible without scrolling
   * on any screen size. Proves the screen is shown.
   */
  protected abstract readonly trait: string;

  /** Where this screen scrolls. Most screens scroll their content; a list can name itself. */
  protected get scrollArea(): string {
    return scrollableArea();
  }

  /** Waits for the screen; `timeout` overrides the default wait (for example, the app's cold start). */
  async waitUntilShown(timeout?: number): Promise<this> {
    await $(this.trait).waitForDisplayed({ timeout });
    return this;
  }

  /**
   * True as soon as the screen is shown, false when it is still not there after the default wait.
   * A check without a wait would answer before a slow device has finished changing the screen. The
   * last look is outside the try, so a lost connection fails the test instead of reading as false.
   */
  async appears(): Promise<boolean> {
    try {
      await this.waitUntilShown();
    } catch {
      // Not shown in time; the line below gives the answer.
    }
    return $(this.trait).isDisplayed();
  }

  protected async tap(locator: string): Promise<void> {
    await (await this.inView(locator)).click();
  }

  protected async fill(locator: string, value: string): Promise<void> {
    const field = await this.inView(locator);
    await field.clearValue();
    await field.setValue(value);
    if (isIOS) await this.closeKeyboard();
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

  /** iOS: the visible texts that follow a label, in reading order, for values that have no id. */
  protected async textsAfter(label: string): Promise<string[]> {
    const texts = await this.textsOf(
      iosPredicate('type == "XCUIElementTypeStaticText" AND visible == 1'),
    );
    const index = texts.indexOf(label);
    if (index === -1) throw new Error(`"${label}" is not on screen. Visible: ${texts.join(', ')}`);
    return texts.slice(index + 1);
  }

  /**
   * The iOS keyboard stays open and covers the button at the bottom; a tap there would hit a key
   * instead, without any error. Only the iPad keyboard has a key that closes it.
   */
  protected async closeKeyboard(): Promise<void> {
    await this.closeNumberPad();
    try {
      await browser.execute('mobile: hideKeyboard');
    } catch (cause) {
      throw new Error(
        'This app cannot close the iPhone keyboard. Run specs that type on an iPad simulator.',
        { cause },
      );
    }
  }

  /**
   * For numbers the iPad can show a small pad in a popover instead of the keyboard, without a key
   * that closes it. While it is open, iOS reports everything behind it as not visible. Like a user,
   * tap outside it: at the left edge, where neither the popover nor a field reaches.
   */
  private async closeNumberPad(): Promise<void> {
    const popover = await $(a11y('PopoverDismissRegion'));
    if (!(await popover.isExisting())) return;
    // A tap on the screen, not on the element: iOS can swap the pad for the keyboard at any moment.
    await browser.execute('mobile: tap', { x: 5, y: 500 });
    await popover.waitForExist({ reverse: true });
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
