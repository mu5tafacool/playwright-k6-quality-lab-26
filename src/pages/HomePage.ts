import { expect, type Locator, type Page } from '@playwright/test';
import type { PizzaRecommendation } from '../api/types';
import { RecommendationCard } from '../components/RecommendationCard';
import { step } from '../utils/step';
import { BasePage } from './BasePage';

export interface PizzaPreferences {
  vegetarian?: boolean;
  excludedTools?: string[];
  customName?: string;
}

export class HomePage extends BasePage {
  protected readonly path = '/';

  readonly pizzaPlease: Locator;
  readonly headline: Locator;
  readonly loginLink: Locator;
  readonly profileLink: Locator;
  readonly errorMessage: Locator;
  readonly recommendation: RecommendationCard;

  // "Advanced" panel
  readonly advancedToggle: Locator;
  readonly vegetarianCheckbox: Locator;
  readonly excludedToolsSelect: Locator;
  readonly customNameInput: Locator;

  constructor(page: Page) {
    super(page);
    this.pizzaPlease = page.getByRole('button', { name: 'Pizza, Please!' });
    this.headline = page.getByRole('heading', { name: /break out of your pizza routine/i });
    this.loginLink = page.getByRole('link', { name: 'Login' });
    this.profileLink = page.getByRole('link', { name: 'Profile' });
    this.errorMessage = page.locator('#error-message');
    this.recommendation = new RecommendationCard(page);

    this.advancedToggle = page.getByText('Advanced', { exact: true });
    this.vegetarianCheckbox = page.getByLabel('Must be vegetarian');
    this.excludedToolsSelect = page.locator('select[multiple]');
    // The result heading reuses id="pizza-name", so the element type is part of the locator.
    this.customNameInput = page.locator('input#pizza-name');
  }

  protected readyIndicator(): Locator {
    return this.pizzaPlease;
  }

  @step()
  async customize(prefs: PizzaPreferences): Promise<void> {
    await this.clickUntil(this.advancedToggle, this.vegetarianCheckbox);
    if (prefs.vegetarian !== undefined) await this.vegetarianCheckbox.setChecked(prefs.vegetarian);
    if (prefs.excludedTools) await this.excludedToolsSelect.selectOption(prefs.excludedTools);
    if (prefs.customName !== undefined) {
      await this.typeLikeUser(this.customNameInput, prefs.customName);
    }
  }

  /** Mobile builds may lay a transparent touch layer over buttons; see BasePage. */
  async tapPizzaPleaseThrough(overlaySelector: string): Promise<void> {
    await this.clickThroughKnownOverlay(this.pizzaPlease, overlaySelector);
  }

  /**
   * Clicks "Pizza, Please!" and returns both the card and the API payload behind it.
   * Fails fast with the HTTP status if the API errors, instead of waiting for a timeout.
   */
  @step()
  async requestPizza(): Promise<{ card: RecommendationCard; pizza: PizzaRecommendation }> {
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/pizza',
      ),
      this.pizzaPlease.click(),
    ]);
    expect(response.ok(), `POST /api/pizza failed with ${response.status()}`).toBe(true);
    await this.recommendation.expectVisible();
    return { card: this.recommendation, pizza: (await response.json()) as PizzaRecommendation };
  }
}
