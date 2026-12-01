import AxeBuilder from '@axe-core/playwright';
import { test, expect, loggedOut } from '../../src/fixtures';
import type { Page } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function scan(page: Page) {
  await page.waitForLoadState('load');
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  // Readable failure output: rule id, impact and the offending elements.
  const summary = results.violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.map((n) => n.target.join(' ')),
  }));
  expect(summary, 'WCAG 2.1 AA violations').toEqual([]);
}

test.describe('Accessibility (WCAG 2.1 AA)', () => {
  test.describe('logged out', () => {
    test.use(loggedOut);

    test('login page', async ({ page, loginPage }) => {
      await loginPage.goto();
      await scan(page);
    });

    test('login page with an error shown', async ({ page, loginPage }) => {
      await loginPage.goto();
      await loginPage.login('wrong', 'wrong');
      await expect(loginPage.error).not.toBeEmpty();
      await scan(page);
    });
  });

  test('products page with assistant conversation', async ({ page, inventoryPage, assistant }) => {
    await inventoryPage.goto();
    await assistant.ask('hiking jacket');
    await scan(page);
  });

  test('cart page', async ({ page, inventoryPage, cartPage }) => {
    await inventoryPage.goto();
    await inventoryPage.addToCart('Fleece Pullover');
    await cartPage.goto();
    await scan(page);
  });

  test('checkout page', async ({ page, inventoryPage, cartPage, checkoutPage }) => {
    await inventoryPage.goto();
    await inventoryPage.addToCart('Fleece Pullover');
    await cartPage.goto();
    await cartPage.checkout.click();
    // Wait for the navigation to finish, or axe starts scanning the old page.
    await expect(page).toHaveURL(/checkout\.html/);
    await expect(checkoutPage.orderTotal).toHaveText('$49.99');
    await scan(page);
  });

  test('login form works with keyboard only', async ({ browser }) => {
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();
    await page.goto('/');
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('Username')).toBeFocused();
    await page.keyboard.type('standard_user');
    await page.keyboard.press('Tab');
    await page.keyboard.type('secret_sauce');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/inventory/);
    await context.close();
  });
});
