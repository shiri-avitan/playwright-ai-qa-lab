import { test, expect } from '../../src/fixtures';
import { customer } from '../../src/data/factories';

test.describe('Cart and checkout', () => {
  test('user can buy two products end to end @smoke', async ({ page, inventoryPage, cartPage, checkoutPage }) => {
    await test.step('add products to the cart', async () => {
      await inventoryPage.goto();
      await inventoryPage.addToCart('Trail Running Shoes', 'Merino Wool Socks');
      await inventoryPage.header.openCart();
    });

    await test.step('review the cart', async () => {
      expect(await cartPage.itemNames()).toEqual(['Trail Running Shoes', 'Merino Wool Socks']);
      await expect(cartPage.total).toHaveText('$105.74');
      await cartPage.checkout.click();
    });

    await test.step('place the order', async () => {
      await expect(checkoutPage.orderTotal).toHaveText('$105.74');
      await checkoutPage.submit(customer);
      await expect(checkoutPage.confirmation).toBeVisible();
      await expect(checkoutPage.orderNumber).toHaveText(/^QA-\d{6}$/);
    });

    await test.step('cart is emptied after the order', async () => {
      await expect(inventoryPage.header.cartBadge).toBeHidden();
      await cartPage.goto();
      await expect(cartPage.emptyMessage).toBeVisible();
    });
  });

  test('removing an item from the cart updates the total', async ({ inventoryPage, cartPage }) => {
    await inventoryPage.goto();
    await inventoryPage.addToCart('Insulated Water Bottle', 'Fleece Pullover');
    await cartPage.goto();

    await cartPage.remove('Fleece Pullover');

    await expect(cartPage.items).toHaveCount(1);
    await expect(cartPage.total).toHaveText('$24.00');
    await expect(cartPage.header.cartBadge).toHaveText('1');
  });

  test('empty cart cannot be checked out', async ({ page, cartPage }) => {
    await cartPage.goto();
    await expect(cartPage.emptyMessage).toBeVisible();
    await expect(cartPage.checkout).toBeDisabled();

    // Going straight to the checkout URL bounces back to the cart.
    await page.goto('/checkout.html');
    await expect(page).toHaveURL(/cart\.html/);
  });

  const validationCases = [
    { title: 'missing first name', data: { ...customer, firstName: '' }, error: 'First name is required' },
    { title: 'missing last name', data: { ...customer, lastName: '  ' }, error: 'Last name is required' },
    { title: 'letters in postal code', data: { ...customer, postalCode: 'ABCDE' }, error: 'Postal code must be 5 to 7 digits' },
    { title: 'postal code too short', data: { ...customer, postalCode: '123' }, error: 'Postal code must be 5 to 7 digits' },
    { title: 'postal code too long', data: { ...customer, postalCode: '12345678' }, error: 'Postal code must be 5 to 7 digits' },
  ];

  for (const { title, data, error } of validationCases) {
    test(`checkout validation: ${title}`, async ({ inventoryPage, cartPage, checkoutPage }) => {
      await inventoryPage.goto();
      await inventoryPage.addToCart('Compact Daypack');
      await cartPage.goto();
      await cartPage.checkout.click();

      await checkoutPage.submit(data);

      await expect(checkoutPage.error).toHaveText(error);
      await expect(checkoutPage.confirmation).toBeHidden();
    });
  }
});
