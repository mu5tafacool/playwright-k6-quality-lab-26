import { expect, type Locator, type Page } from '@playwright/test';

export type CardField = 'Name' | 'Dough' | 'Tool' | 'Calories per slice';

/** The pizza result card on the home page, including its rating buttons. */
export class RecommendationCard {
  readonly root: Locator;
  readonly loveIt: Locator;
  readonly noThanks: Locator;
  readonly rateResult: Locator;

  constructor(page: Page) {
    this.root = page.locator('#recommendations');
    this.loveIt = page.getByRole('button', { name: 'Love it!' });
    this.noThanks = page.getByRole('button', { name: 'No thanks' });
    this.rateResult = page.locator('#rate-result');
  }

  async expectVisible(): Promise<void> {
    await expect(this.root, 'recommendation card is not shown').toBeVisible();
  }

  /** The "Label: value" line of the card, as a Locator so assertions auto-retry. */
  field(label: CardField): Locator {
    return this.root.getByText(new RegExp(`^\\s*${label}:`));
  }

  /** Web-first check that a field has a non-empty value. */
  async expectFilled(label: CardField): Promise<void> {
    await expect(this.field(label), `card field "${label}" is empty`).toHaveText(
      new RegExp(`^\\s*${label}:\\s*\\S+`),
    );
  }
}
