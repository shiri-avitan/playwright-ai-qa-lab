import { Locator, Page } from '@playwright/test';

/** Header component shared by every logged-in page. */
export class Header {
  readonly currentUser: Locator;
  readonly cartLink: Locator;
  readonly cartBadge: Locator;
  readonly logout: Locator;

  constructor(page: Page) {
    this.currentUser = page.getByTestId('current-user');
    this.cartLink = page.getByTestId('cart-link');
    this.cartBadge = page.getByTestId('cart-badge');
    this.logout = page.getByRole('button', { name: 'Log out' });
  }

  async openCart() {
    await this.cartLink.click();
  }
}
