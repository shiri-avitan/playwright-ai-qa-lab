import { Locator, Page } from '@playwright/test';
import { Header } from './Header';

export class CartPage {
  readonly header: Header;
  readonly items: Locator;
  readonly total: Locator;
  readonly emptyMessage: Locator;
  readonly checkout: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.items = page.getByTestId('cart-item');
    this.total = page.getByTestId('cart-total');
    this.emptyMessage = page.getByText('Your cart is empty.');
    this.checkout = page.getByRole('button', { name: 'Checkout' });
  }

  async goto() {
    await this.page.goto('/cart.html');
  }

  async itemNames() {
    return this.items.getByTestId('item-name').allTextContents();
  }

  async remove(name: string) {
    await this.page.getByRole('button', { name: `Remove ${name} from cart` }).click();
  }
}
