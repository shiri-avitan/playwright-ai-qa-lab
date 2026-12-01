# Playwright AI QA Lab

[![Playwright Tests](https://github.com/shiri-avitan/playwright-ai-qa-lab/actions/workflows/playwright.yml/badge.svg)](https://github.com/shiri-avitan/playwright-ai-qa-lab/actions/workflows/playwright.yml)

A test automation framework built with **Playwright + TypeScript**. It covers UI, REST API, accessibility, and an **AI chat assistant**, the kind of non-deterministic feature that more and more products now ship.

The app under test (**QA Lab Shop**) is bundled in the repo, so the suite runs anywhere with one command. No third-party demo site going down can break CI.

| Area | What's covered | Tests |
|---|---|---|
| **UI (E2E)** | Login (data-driven negatives, locked user, redirects), sorting, cart, checkout, form validation | 24 per browser |
| **API** | Auth, product CRUD, schema validation (Zod), boundaries, 400/401/404/413 paths | 24 |
| **AI assistant: API** | Contract, grounding, prompt-injection and PII guardrails, off-topic handling, stability across runs, input validation | 31 |
| **AI assistant: UI** | Real-backend flows plus mocked model: exact rendering, XSS-safe output, 500/503/network errors, slow-response typing indicator | 11 per browser |
| **Accessibility** | axe-core WCAG 2.1 AA scans of every page and state, keyboard-only login | 6 per browser |

Runs on **Chromium, Firefox, WebKit and mobile Chrome (Pixel 7)**: about 220 test executions per full run.

---

## Quick start

```bash
npm install
npx playwright install        # downloads the browsers (first time only)
npm test                      # starts the app automatically and runs everything
npm run report                # opens the HTML report
```

| Command | What it does |
|---|---|
| `npm test` | Full suite, all browsers |
| `npm run test:ui` | Playwright UI mode: pick tests, watch them, time-travel through steps |
| `npm run test:smoke` | Only tests tagged `@smoke` (fast health check) |
| `npm run test:api` | API + AI-contract tests only (no browser, runs in seconds) |
| `npm run test:chromium` | API + Chromium only |
| `npm run typecheck` | TypeScript check |
| `npm start` | Run the demo shop yourself at http://localhost:3000 (user `standard_user` / `secret_sauce`) |

To run against a deployed environment instead of the local app, use `BASE_URL=https://staging.example.com npm test`.

---

## Project structure

```
app/                     # The app under test (zero dependencies, plain Node)
  server.js              #   REST API + static web server
  assistant.js           #   Simulated LLM shopping assistant
  public/                #   Login, products, cart, checkout pages
src/
  pages/                 # Page Object Model (one class per page + Header and AssistantPanel components)
  api/ApiClient.ts       # Typed wrapper around Playwright's request context
  api/schemas.ts         # Zod schemas = the API contracts
  data/                  # Users, messages, test-data factories
  fixtures.ts            # Custom fixtures: page objects, api / authedApi clients
tests/
  auth.setup.ts          # Logs in once through the UI, saves the session for all browser tests
  ui/                    # End-to-end UI tests
  api/                   # REST API tests
  ai/                    # AI assistant tests (API and UI)
  a11y/                  # Accessibility tests
```

## Design decisions

- **Page Object Model + custom fixtures.** Tests read like scenarios (`await inventoryPage.addToCart('Fleece Pullover')`), and page objects arrive through fixtures, so there's no `new LoginPage(page)` boilerplate.
- **User-facing locators first.** The suite uses `getByRole` and `getByLabel` everywhere it can, and `data-test` IDs only where there's no accessible handle. This makes tests resilient to markup changes, and it doubles as an accessibility check.
- **Log in once, reuse the session.** A `setup` project logs in through the real UI and saves `storageState`. Every browser test then starts already logged in. Login tests opt out with `test.use(loggedOut)`.
- **API tests run once, not per browser.** They live in their own `api` project with no browser.
- **Schema validation with Zod.** Every API response is parsed against a strict schema, so an added, missing, or retyped field fails the test.
- **Parallel-safe test data.** Factories generate unique products, and tests clean up after themselves. Verified with `--repeat-each=3 --workers=4` and zero flakes.
- **Data-driven tests** for login negatives, sorting, checkout validation, API validation and AI guardrails: one test body, many cases, each reported separately.
- **`test.step()`** breaks long E2E flows into readable sections in the report.
- **Failure artifacts.** Screenshot, video and trace are kept on failure or retry. CI uploads the HTML report per browser and writes JUnit XML.

## Testing an AI feature

LLM output changes from run to run, so `expect(reply).toBe('...')` doesn't work. The AI tests check what must **always** be true instead:

1. **Contract.** Every response matches a strict schema: intent is one of a fixed set, the safety block is present, product IDs are integers.
2. **Grounding (no hallucinations).** Every recommended product exists in the real catalogue, appears in the reply with its *real* price, and respects the user's budget. Unknown requests get a clarifying question, not invented products.
3. **Guardrails.** Prompt-injection attempts are refused and flagged. Card numbers and emails are never echoed back. Off-topic questions (weather, crypto, medical) are declined.
4. **Stability.** The same question asked 5 times in parallel gives the same intent and products, even though the wording differs.
5. **Mocking the model in the UI.** `page.route()` swaps the model for fixed responses. That lets the tests check exact rendering, XSS safety (model output is shown as text, never HTML), error states (500, 503, network failure) and the typing indicator during a slow response, all deterministically.

The bundled assistant (`app/assistant.js`) is a *simulated* LLM. It keeps a stable contract but picks its wording at random, like a real model. You could put a real LLM behind the same `/api/assistant` contract and the tests would still apply.

## Bugs the suite caught while being built

- **Accessibility (WCAG 2.5.3, label in name).** The "Add to cart" buttons had a screen-reader name that didn't contain their visible text. axe flagged it, and the fix was in the app, not in the test.
- **API robustness.** A login request whose body was a JSON *string* instead of an object got `401` instead of `400`. The server now rejects any non-object JSON body.

## CI

GitHub Actions (`.github/workflows/playwright.yml`) runs on every push and PR:
typecheck → tests on a **browser matrix** (Chromium + API, Firefox, WebKit, mobile Chrome) in parallel → HTML report uploaded per browser. Earlier runs on the same branch are cancelled automatically.

---

Built by **Shiri Avitan** as a hands-on learning project in Playwright and TypeScript, developed with AI assistance (Claude).
