import { test, expect } from '../../src/fixtures';
import { ErrorSchema, LoginResponseSchema } from '../../src/api/schemas';
import { messages, users } from '../../src/data/users';

test.describe('Auth API', () => {
  test('returns a token for valid credentials @smoke', async ({ request }) => {
    const response = await request.post('/api/auth/login', { data: users.standard });

    expect(response.status()).toBe(200);
    const body = LoginResponseSchema.parse(await response.json());
    expect(body.username).toBe(users.standard.username);
  });

  test('each login issues a new token', async ({ request }) => {
    const tokens = new Set<string>();
    for (let i = 0; i < 3; i++) {
      const response = await request.post('/api/auth/login', { data: users.standard });
      tokens.add((await response.json()).token);
    }
    expect(tokens.size).toBe(3);
  });

  test('rejects a wrong password with 401', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: { username: users.standard.username, password: 'nope' },
    });
    expect(response.status()).toBe(401);
    expect(ErrorSchema.parse(await response.json()).error).toBe(messages.invalidCredentials);
  });

  test('rejects a locked user with 423', async ({ request }) => {
    const response = await request.post('/api/auth/login', { data: users.locked });
    expect(response.status()).toBe(423);
    expect((await response.json()).error).toBe(messages.lockedOut);
  });

  const badBodies = [
    { title: 'malformed JSON', raw: '{not json' },
    { title: 'a JSON string', raw: '"standard_user"' },
    { title: 'a JSON array', raw: '["standard_user", "secret_sauce"]' },
  ];

  for (const { title, raw } of badBodies) {
    test(`rejects ${title} with 400`, async ({ request }) => {
      const response = await request.post('/api/auth/login', {
        data: Buffer.from(raw),
        headers: { 'Content-Type': 'application/json' },
      });
      expect(response.status()).toBe(400);
    });
  }
});
