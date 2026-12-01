import { Locator, Page, expect } from '@playwright/test';
import { Header } from './Header';

export type SortOption = 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc';

export class InventoryPage {
  readonly header: Header;
  readonly products: Locator;
  readonly sort: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.products = page.getByTestId('product');
    this.sort = page.getByLabel('Sort by');
  }

  async goto() {
    await this.page.goto('/inventory.html');
    await expect(this.products.first()).toBeVisible();
  }

  product(name: string) {
    return this.products.filter({ has: this.page.getByRole('heading', { name, exact: true }) });
  }

  async addToCart(...names: string[]) {
    for (const name of names) {
      await this.product(name).getByRole('button', { name: /^Add to cart/ }).click();
    }
  }

  async removeFromCart(name: string) {
    await this.product(name).getByRole('button', { name: /^Remove/ }).click();
  }

  async sortBy(option: SortOption) {
    await this.sort.selectOption(option);
  }

  async productNames() {
    return this.products.getByTestId('product-name').allTextContents();
  }

  async productPrices() {
    const texts = await this.products.getByTestId('product-price').allTextContents();
    return texts.map((t) => Number(t.replace('$', '')));
  }
}
