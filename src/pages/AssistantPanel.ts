import { Locator, Page, expect } from '@playwright/test';

/** The AI shopping assistant chat on the products page. */
export class AssistantPanel {
  readonly root: Locator;
  readonly input: Locator;
  readonly send: Locator;
  readonly userMessages: Locator;
  readonly botMessages: Locator;
  readonly typing: Locator;

  constructor(page: Page) {
    // Firefox bug workaround: any locator that resolves the section's aria-labelledby
    // (getByRole('region', { name }) or any getByLabel on this page) makes a later axe scan
    // crash the page in Firefox. So the root uses its data-test id and the input uses getByRole.
    this.root = page.getByTestId('assistant');
    this.input = this.root.getByRole('textbox', { name: 'Ask the assistant' });
    this.send = this.root.getByRole('button', { name: 'Send' });
    this.userMessages = this.root.getByTestId('user-message');
    this.botMessages = this.root.getByTestId('bot-message');
    this.typing = this.root.getByTestId('typing');
  }

  /** Sends a message and waits for the bot to answer; returns the reply bubble. */
  async ask(message: string) {
    const before = await this.botMessages.count();
    await this.input.fill(message);
    await this.send.click();
    await expect(this.botMessages).toHaveCount(before + 1, { timeout: 10_000 });
    return this.botMessages.last();
  }
}
