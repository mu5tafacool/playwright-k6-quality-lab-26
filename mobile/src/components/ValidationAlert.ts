// iOS only: the app reports form errors in a system alert, one at a time. Android shows them
// under the fields instead.
import { browser } from '@wdio/globals';

const isOpen = async (): Promise<boolean> => {
  try {
    await browser.getAlertText();
    return true;
  } catch {
    return false;
  }
};

export const validationAlert = {
  /** The message without the alert's title. Closes the alert, so the form can be used again. */
  async readAndClose(): Promise<string> {
    await browser.waitUntil(isOpen, { timeoutMsg: 'No validation alert appeared' });
    const text = await browser.getAlertText();
    await browser.acceptAlert();
    return text.split('\n').slice(1).join('\n');
  },
};
