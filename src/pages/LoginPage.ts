import type { Locator, Page } from '@playwright/test';
import type { Credentials } from '../api/types';
import { step } from '../utils/step';
import { BasePage } from './BasePage';

/**
 * /login — every locator for this screen lives here and only here.
 * If the UI changes, edit the locator once; every test that logs in keeps working.
 */
export class LoginPage extends BasePage {
  protected readonly path = '/login';

  readonly username: Locator;
  readonly password: Locator;
  readonly signIn: Locator;
  readonly ratingsHeading: Locator;
  readonly ratingItems: Locator;
  readonly logout: Locator;
  readonly clearRatings: Locator;

  constructor(page: Page) {
    super(page);
    this.username = page.locator('#username');
    this.password = page.locator('#password');
    this.signIn = page.getByRole('button', { name: 'Sign in' });
    this.ratingsHeading = page.getByRole('heading', { name: 'Your Pizza Ratings:' });
    this.ratingItems = page.getByRole('listitem').filter({ hasText: /^Rating ID:/ });
    this.logout = page.getByRole('button', { name: 'Logout' });
    this.clearRatings = page.getByRole('button', { name: 'Clear Ratings' });
  }

  /** Ready means either the form or the logged-in profile is shown. */
  protected readyIndicator(): Locator {
    return this.signIn.or(this.ratingsHeading);
  }

  @step()
  async loginAs(user: Credentials): Promise<void> {
    await this.fillAndVerify(this.username, user.username);
    await this.password.fill(user.password);
    await this.signIn.click();
    await this.ratingsHeading.waitFor();
  }

  /** Texts of the "Rating ID: …" rows, once at least `minCount` have rendered. */
  @step()
  async ratings(minCount = 1): Promise<string[]> {
    return this.textsWhenRendered(this.ratingItems, minCount);
  }

  /** The session token cookie the server sets after a successful login. */
  async sessionToken(): Promise<string | undefined> {
    return (await this.cookie('qp_user_token'))?.value;
  }
}
