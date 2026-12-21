# Testing Strategy & CI/CD Pipeline

TailorCV uses a **3-layer testing pyramid** automated via **GitHub Actions** (`.github/workflows/ci.yml`).

---

## Layer 1: Backend Unit & Security Tests (`node:test`)
- **`src/services/tailorService.test.ts`**:
  - Word/tech boundary matching (`java` vs `javascript`, `c++`, `node.js`).
  - Python Backend Engineer job ad → skill bolding, Engineering experience variant selection, Python project prioritization.
  - Product Manager job ad → PM experience variant, PM summary selection, PM project prioritization.
  - ATS wording adaptation (`Node.js` → `NODEJS` when job ad uses `NODEJS`).
- **`src/services/cvImportService.test.ts`**:
  - Heuristic parsing of contact info, profile, work experience dates/bullets, categorized skills, inline languages, and education.
- **`src/middleware/auth.test.ts`**:
  - `requireAuth` rejects missing/invalid JWTs and attaches `userId`/`userEmail` on valid tokens.
  - Zod URL schemas reject `javascript:` and `data:` protocols.
  - `TailorRequestSchema` rejects short/empty job ads.

## Layer 2: Backend HTTP + MongoDB Integration Tests (`node:test` + `fetch`)
- **`src/routes/api.integration.test.ts`**:
  - Boots the real Express app (`createApp()`) on an ephemeral port connected to a live MongoDB database (`TEST_MONGODB_URI`).
  - Verifies registration, duplicate email `409`, multi-tenant ownership isolation (User B receives `404` for User A's CV), skill creation, `/tailor`, `/meta` section reordering, persistent `skillsCategories`, and cascading account deletion.
  - Automatically skips locally when `TEST_MONGODB_URI` is not provided; always executes in GitHub Actions against a `mongo:7` service container.

## Layer 3: Frontend E2E Browser Tests (Playwright + Chromium)
- **`cv-builder-client/e2e/cv-builder.spec.ts`**:
  - Runs against the built Vite production preview (`npm run preview`) in headless Chromium.
  - Covers Login → Job Tailor scan & match report → Skills live search, visible/inventory demarcation & collapsible Add Skill → Dark Mode toggle → 1-Page View modal → Account Settings modal.

---

## GitHub Actions CI/CD (`.github/workflows/ci.yml`)

Triggered on every `push` to `main` and every `pull_request`:

1. **`backend-ci`**: Spins up `mongo:7`, runs `npm ci`, compiles TypeScript (`tsc`), and runs all unit, security, and MongoDB integration tests (`npm test`).
2. **`frontend-ci`**: Runs `npm ci`, ESLint (`npm run lint`), and production build (`npm run build`).
3. **`e2e-playwright`** (`needs: [backend-ci, frontend-ci]`): Installs Playwright Chromium, builds the frontend, runs `npm run test:e2e`, and uploads the Playwright HTML report artifact on failure.
