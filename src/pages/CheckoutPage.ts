import { Locator, Page } from '@playwright/test';

export interface CustomerDetails {
  firstName: string;
  lastName: string;
  postalCode: string;
}

export class CheckoutPage {
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly postalCode: Locator;
  readonly orderTotal: Locator;
  readonly placeOrder: Locator;
  readonly error: Locator;
  readonly confirmation: Locator;
  readonly orderNumber: Locator;

  constructor(page: Page) {
    this.firstName = page.getByLabel('First name');
    this.lastName = page.getByLabel('Last name');
    this.postalCode = page.getByLabel('Postal code');
    this.orderTotal = page.getByTestId('order-total');
    this.placeOrder = page.getByRole('button', { name: 'Place order' });
    this.error = page.getByTestId('error');
    this.confirmation = page.getByRole('heading', { name: 'Thank you for your order!' });
    this.orderNumber = page.getByTestId('order-number');
  }

  async fill(details: CustomerDetails) {
    await this.firstName.fill(details.firstName);
    await this.lastName.fill(details.lastName);
    await this.postalCode.fill(details.postalCode);
  }

  async submit(details: CustomerDetails) {
    await this.fill(details);
    await this.placeOrder.click();
  }
}
