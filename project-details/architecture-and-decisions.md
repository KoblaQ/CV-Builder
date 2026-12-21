# Architecture & Technical Decisions (ADRs)

## System Overview

TailorCV follows a decoupled **client-server REST architecture**:

```text
┌─────────────────────────────────────────────┐
│  React 19 + TypeScript + Tailwind v4 SPA    │
│  (Vite, Axios, Live A4 Preview, @media print)│
└─────────────────────┬───────────────────────┘
                      │ HTTPS / JSON + Bearer JWT
                      ▼
┌─────────────────────────────────────────────┐
│  Express 5 + TypeScript REST API            │
│  Helmet · CORS · Tiered Rate Limits · Zod   │
│  ├── /api/auth             (JWT + Google)   │
│  ├── /api/cvs              (CRUD/Tailor/Imp)│
│  ├── /api/users            (Profile/Delete) │
│  └── /api/skillsCategories (Per-user cats)  │
└─────────────────────┬───────────────────────┘
                      │ Mongoose ODM
                      ▼
┌─────────────────────────────────────────────┐
│  MongoDB (Users, CVs, SkillsCategories)     │
└─────────────────────────────────────────────┘
```

---

## Architectural Decision Records (ADRs)

### ADR-01: MongoDB Document Model per CV (vs. Normalized SQL)
- **Decision**: Store each CV as a self-contained MongoDB document with embedded subdocuments (`personalInfo`, `aboutMe[]`, `workExperience[]` with nested `versions[]`, `skills[]`, `projects[]`, `education[]`, `customSections[]`).
- **Rationale**:
  - A CV is read, duplicated (`Master CV` → `Job Copy`), reordered, and tailored as a single aggregate unit. Embedding avoids 7+ table joins on every load and makes cloning a CV a single document insert.
  - Flexible custom sections (`customSections[]`) and evolving metadata (`sectionOrder`, `sectionVisibility`) map naturally to document storage.
- **When to revisit**: If the product expands into cross-CV shared blocks (editing one experience updates 15 CVs) or relational billing/application analytics, migrate to **PostgreSQL (Prisma/Drizzle)** with relational tables + `JSONB` snapshots.

### ADR-02: Deterministic Tailoring Engine (vs. LLM-Only Tailoring)
- **Decision**: Implement job-ad scanning, ATS wording adaptation, experience variant scoring, and project ranking deterministically in TypeScript (`tailorService.ts`).
- **Rationale**:
  - **Zero latency & zero per-request API cost**: Runs in ~2–5 ms on the server with no external API keys required.
  - **100% truthful & hallucination-free**: Never invents skills or experience the user does not have—it only emphasizes, reorders, and switches between the user's own verified content.
  - **Explainable & testable**: Every match score, selected variant, and project ranking is reproducible and covered by deterministic unit tests.
- **Future extension**: An optional opt-in LLM layer (e.g., Gemini/OpenAI) can be layered on top later for bullet rewriting or cover letter generation without replacing the deterministic core.

### ADR-03: Browser `@media print` PDF Export (vs. Headless Puppeteer on Server)
- **Decision**: Render an exact A4 (`210mm × 297mm`) preview in the browser and export PDFs via native `window.print()` with `@page { size: A4; margin: 0; }`.
- **Rationale**:
  - **WYSIWYG accuracy**: What the user sees in the live preview and 1-Page View is pixel-identical to the exported PDF, with selectable ATS-friendly text (not rasterized images).
  - **Zero server memory overhead**: Avoids running heavy Chromium instances on the backend server.
  - Setting `@page { margin: 0; }` and moving visual page padding (`12mm 15mm`) onto `.cv-paper` suppresses browser-injected print headers/footers (date, page title, and URL).

### ADR-04: Stateless JWT + Server-Side Google ID Token Verification
- **Decision**: Issue signed 7-day JWTs on login/register/Google Sign-In and verify Google credentials server-side via `google-auth-library` (`OAuth2Client.verifyIdToken`).
- **Rationale**:
  - Keeps the Express API stateless and easy to scale horizontally without session stores.
  - Avoids heavy OAuth redirect state machinery by using Google Identity Services on the client + cryptographic verification on the server.
- **Security roadmap**: Tokens are currently persisted in `localStorage` for MVP simplicity. Upgrading to `HttpOnly; Secure; SameSite=Lax` cookies with short-lived access + refresh tokens is the planned v2 hardening step.

### ADR-05: Per-User Tenant Isolation & Defense-in-Depth
- **Decision**: Every CV and `SkillsCategory` query filters by `{ _id, user: req.userId }` extracted strictly from the verified JWT—never trusting a `user` field from the request body.
- **Additional layers**:
  - `helmet()` security headers + strict `CLIENT_ORIGIN` CORS allowlist.
  - Tiered rate limiting: `300 req / 15 min` global API, `20 req / 15 min` on auth endpoints, and `15 req / 15 min` on `/api/cvs/import`.
  - Multer memory uploads capped at `5 MB` with extension + MIME `fileFilter`.
  - Protocol allowlisting (`http://`, `https://`, `mailto:`) on both backend Zod schemas and frontend `<a href>` rendering to prevent `javascript:` URL injection.
  - Swagger `/api-docs` disabled in `NODE_ENV=production`.
  - Graceful `SIGTERM`/`SIGINT` shutdown closing HTTP connections and Mongoose cleanly.
