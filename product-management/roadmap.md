# Product Roadmap

## Phase 1: Core Multi-User Foundation (Completed)
**Goal:** Move from a single-user local prototype to a secure, multi-tenant CV studio.
- JWT authentication (`register`, `login`, `me`) + `bcrypt` hashing + starter `Master CV` creation.
- Multi-CV switcher (Create, Duplicate, Delete) scoped strictly to the authenticated user.
- Full CRUD editors for Personal Info, Summaries, Experience, Skills, Projects, Education, Certifications, and Languages.

## Phase 2: Job-Ad Tailoring & ATS Intelligence (Completed)
**Goal:** Deliver the core differentiating value proposition—tailoring a CV to a job ad in seconds.
- Deterministic Job-Ad Scanner with boundary-aware keyword matching, match score, and missing-keyword gap detection.
- Multi-variant Work Experience (`versions[]`) with automatic role-variant switching.
- Tech-stack project scoring, prioritization, and visibility filtering.
- ATS skill wording adaptation (`Node.js` → `NODEJS`), searchable skills inventory, and PDF/DOCX/TXT resume import.

## Phase 3: UX Polish, Security Hardening & CI/CD (Completed)
**Goal:** Make the application visually polished, safe, and regression-proof.
- Professional 1-page A4 CV template with click-to-edit sections, drag-and-drop section reordering, 1-page fit indicator, Compact spacing toggle, and clean `@page { margin: 0 }` PDF export.
- Custom sections, section visibility toggles, Google (Gmail) Sign-In, Account Settings modal, and OS-aware Dark Mode.
- Security audit fixes (tiered rate limiting, Multer `fileFilter`, URL sanitization, persistent per-user skill categories, dev-only Swagger, graceful shutdown).
- 3-layer test suite (Unit/Security, MongoDB API Integration, Playwright E2E) + GitHub Actions CI/CD.

## Phase 4: Public Launch Readiness — v1.1 (Next 2–4 Weeks)
**Goal:** Prepare for open public signups and production operations.
- Email verification & Forgot Password recovery flow.
- `HttpOnly` cookie session hardening + refresh token rotation.
- One-click **Undo Tailor** snapshot history.
- Production deployment (Vercel/Cloudflare Pages + Railway/Render + MongoDB Atlas) with structured logging (`pino`) and uptime alerts.

## Phase 5: Growth & Monetization — v2.0 (Months 2–4)
**Goal:** Expand retention and introduce optional Pro features.
- **Job Application Tracker** linking each job application status to the exact tailored CV exported.
- **Optional AI Assistant** (bullet impact suggestions & tailored cover letters).
- **Multi-Template Switcher** (2–3 ATS-safe templates) + shareable public CV links.
- Usage analytics & Stripe Pro tier (if monetized).
