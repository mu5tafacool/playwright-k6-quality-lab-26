// Shared behaviour for every screen object. Screens describe what a user can do; this class holds
// the "how" (waiting, typing, reading text), so a fix here fixes every screen at once.
import { $, $$ } from '@wdio/globals';

export abstract class BaseScreen {
  /** A locator that is only on this screen: proves the screen is shown. */
  protected abstract readonly trait: string;

  async waitUntilShown(): Promise<this> {
    await $(this.trait).waitForDisplayed();
    return this;
  }

  async isShown(): Promise<boolean> {
    return $(this.trait).isDisplayed();
  }

  protected async tap(locator: string): Promise<void> {
    await $(locator).click();
  }

  protected async fill(locator: string, value: string): Promise<void> {
    const field = $(locator);
    await field.clearValue();
    await field.setValue(value);
  }

  protected async textOf(locator: string): Promise<string> {
    return $(locator).getText();
  }

  /** Texts of all matching elements; an empty list when there are none. */
  protected async textsOf(locator: string): Promise<string[]> {
    return $$(locator).map((element) => element.getText());
  }
}
