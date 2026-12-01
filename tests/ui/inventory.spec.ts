import { test, expect } from '../../src/fixtures';
import { SortOption } from '../../src/pages/InventoryPage';

test.describe('Products page', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test('shows the catalogue from the API', async ({ inventoryPage, api }) => {
    const apiProducts = await (await api.listProducts()).json();
    const seeded = apiProducts.filter((p: { category: string }) => p.category !== 'test');

    for (const product of seeded) {
      const card = inventoryPage.product(product.name);
      await expect(card).toBeVisible();
      await expect(card.getByTestId('product-price')).toHaveText(`$${product.price.toFixed(2)}`);
    }
  });

  const sortCases: { option: SortOption; key: 'name' | 'price'; dir: 1 | -1 }[] = [
    { option: 'name-asc', key: 'name', dir: 1 },
    { option: 'name-desc', key: 'name', dir: -1 },
    { option: 'price-asc', key: 'price', dir: 1 },
    { option: 'price-desc', key: 'price', dir: -1 },
  ];

  for (const { option, key, dir } of sortCases) {
    test(`sorts products by ${option}`, async ({ inventoryPage }) => {
      await inventoryPage.sortBy(option);

      if (key === 'name') {
        const names = await inventoryPage.productNames();
        expect(names).toEqual([...names].sort((a, b) => dir * a.localeCompare(b)));
      } else {
        const prices = await inventoryPage.productPrices();
        expect(prices).toEqual([...prices].sort((a, b) => dir * (a - b)));
      }
    });
  }

  test('adding and removing items updates the cart badge', async ({ inventoryPage }) => {
    const { cartBadge } = inventoryPage.header;
    await expect(cartBadge).toBeHidden();

    await inventoryPage.addToCart('Trail Running Shoes', 'Fleece Pullover');
    await expect(cartBadge).toHaveText('2');

    await inventoryPage.removeFromCart('Trail Running Shoes');
    await expect(cartBadge).toHaveText('1');
    await expect(
      inventoryPage.product('Trail Running Shoes').getByRole('button', { name: /^Add/ }),
    ).toBeVisible();
  });

  test('cart survives a page reload', async ({ page, inventoryPage }) => {
    await inventoryPage.addToCart('Compact Daypack');
    await page.reload();
    await expect(inventoryPage.header.cartBadge).toHaveText('1');
  });
});
