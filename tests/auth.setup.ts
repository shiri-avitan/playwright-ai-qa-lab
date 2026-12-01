import { test as setup, expect } from '@playwright/test';
import { AUTH_FILE } from '../playwright.config';
import { LoginPage } from '../src/pages/LoginPage';
import { users } from '../src/data/users';

// Log in once through the real UI and reuse the session in every browser test.
setup('authenticate as standard user', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(users.standard.username, users.standard.password);
  await expect(page).toHaveURL(/inventory/);
  await page.context().storageState({ path: AUTH_FILE });
});
