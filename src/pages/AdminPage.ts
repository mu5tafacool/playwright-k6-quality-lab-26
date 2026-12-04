import type { Locator, Page } from '@playwright/test';
import { step } from '../utils/step';
import { BasePage } from './BasePage';

export class AdminPage extends BasePage {
  protected readonly path = '/admin';

  readonly username: Locator;
  readonly password: Locator;
  readonly signIn: Locator;
  readonly latestHeading: Locator;
  readonly logout: Locator;
  readonly recommendations: Locator;

  constructor(page: Page) {
    super(page);
    this.username = page.locator('#username');
    this.password = page.locator('#password');
    this.signIn = page.getByRole('button', { name: 'Sign in' });
    this.latestHeading = page.getByRole('heading', { name: 'Latest pizza recommendations' });
    this.logout = page.getByRole('button', { name: 'Logout' });
    this.recommendations = page.getByRole('listitem');
  }

  protected readyIndicator(): Locator {
    return this.signIn.or(this.latestHeading);
  }

  @step()
  async loginAs(user: string, password: string): Promise<void> {
    await this.username.fill(user);
    await this.password.fill(password);
    await this.signIn.click();
    await this.latestHeading.waitFor();
  }
}
