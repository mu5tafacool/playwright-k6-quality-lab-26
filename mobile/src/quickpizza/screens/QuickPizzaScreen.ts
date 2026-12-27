// What all screens of our own app have in common, on top of BaseScreen.
import { $ } from '@wdio/globals';

import { BaseScreen } from '../../screens/BaseScreen.ts';

export abstract class QuickPizzaScreen extends BaseScreen {
  /** The screen's testID is on its scroll view, so it proves the screen and is what scrolls. */
  protected override get scrollArea(): string {
    return this.trait;
  }

  /** Most texts come with a server answer, so give them time before looking for them. */
  protected override async textOf(locator: string): Promise<string> {
    await $(locator).waitForExist();
    return super.textOf(locator);
  }

  /** Our screens start at the top, so the keyboard covers no button and can stay open. */
  protected override async closeKeyboard(): Promise<void> {}
}
