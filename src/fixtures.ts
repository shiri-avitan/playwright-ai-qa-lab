import { test as base } from '@playwright/test';
import { ApiClient } from './api/ApiClient';
import { AssistantPanel } from './pages/AssistantPanel';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { InventoryPage } from './pages/InventoryPage';
import { LoginPage } from './pages/LoginPage';

type Fixtures = {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  assistant: AssistantPanel;
  /** Unauthenticated API client. */
  api: ApiClient;
  /** API client logged in as standard_user. */
  authedApi: ApiClient;
};

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  inventoryPage: async ({ page }, use) => use(new InventoryPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
  assistant: async ({ page }, use) => use(new AssistantPanel(page)),
  api: async ({ request }, use) => use(new ApiClient(request)),
  authedApi: async ({ request }, use) => use(await new ApiClient(request).login()),
});

export { expect } from '@playwright/test';

/** Use in a describe block to run tests logged out. */
export const loggedOut = { storageState: { cookies: [], origins: [] } };
