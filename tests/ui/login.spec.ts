import { test, expect, loggedOut } from '../../src/fixtures';
import { messages, users } from '../../src/data/users';

test.describe('Login', () => {
  test.use(loggedOut);

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('standard user can log in @smoke', async ({ page, loginPage, inventoryPage }) => {
    await loginPage.login(users.standard.username, users.standard.password);

    await expect(page).toHaveURL(/inventory/);
    await expect(inventoryPage.header.currentUser).toHaveText(users.standard.username);
    await expect(inventoryPage.products).not.toHaveCount(0);
  });

  test('locked out user sees an error', async ({ loginPage }) => {
    await loginPage.login(users.locked.username, users.locked.password);
    await loginPage.expectError(messages.lockedOut);
  });

  const invalidCases = [
    { title: 'wrong password', username: users.standard.username, password: 'wrong', error: messages.invalidCredentials },
    { title: 'unknown user', username: 'no_such_user', password: 'secret_sauce', error: messages.invalidCredentials },
    { title: 'empty username', username: '', password: 'secret_sauce', error: messages.usernameRequired },
    { title: 'empty password', username: users.standard.username, password: '', error: messages.passwordRequired },
    { title: 'case-sensitive username', username: 'STANDARD_USER', password: 'secret_sauce', error: messages.invalidCredentials },
  ];

  for (const { title, username, password, error } of invalidCases) {
    test(`rejects login: ${title}`, async ({ loginPage }) => {
      await loginPage.login(username, password);
      await loginPage.expectError(error);
    });
  }

  test('protected pages redirect to login when logged out', async ({ page }) => {
    for (const path of ['/inventory.html', '/cart.html', '/checkout.html']) {
      await page.goto(path);
      await expect(page, `${path} should redirect`).toHaveURL(/\/(index\.html)?$/);
    }
  });
});

test.describe('Logout', () => {
  test('user can log out and session is cleared', async ({ page, inventoryPage }) => {
    await inventoryPage.goto();
    await inventoryPage.header.logout.click();

    await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
    await page.goto('/inventory.html');
    await expect(page).toHaveURL(/\/(index\.html)?$/);
  });
});
