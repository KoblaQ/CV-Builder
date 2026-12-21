# Prioritized Product Backlog

Prioritized using **MoSCoW** (`Must`, `Should`, `Could`, `Won't (Now)`) with T-shirt effort estimates (`XS`, `S`, `M`, `L`).

---

## Completed — v1.0 (Production MVP)

| ID | Priority | Effort | Backlog Item | Status |
| --- | --- | --- | --- | --- |
| BL-01 | Must | M | Multi-user Email/Password auth (JWT + bcrypt) & per-user tenant isolation | Done |
| BL-02 | Must | M | Master CV CRUD (Personal Info, Summary, Experience, Skills, Projects, Education, Certs, Languages) | Done |
| BL-03 | Must | L | Deterministic Job-Ad Tailoring Engine (boundary matching, match score, missing keywords) | Done |
| BL-04 | Must | M | Multi-variant Work Experience (Role Variants + automatic switching in Job Tailor) | Done |
| BL-05 | Must | M | Project prioritization & visibility filtering by matched tech stack | Done |
| BL-06 | Must | M | Live A4 CV Preview + Clean Print-to-PDF (`@page { margin: 0 }`) + 1-Page View modal | Done |
| BL-07 | Must | M | Existing CV Import (PDF / DOCX / TXT upload + heuristic parser) | Done |
| BL-08 | Should | S | ATS skill wording adaptation (`Node.js` ↔ `NODEJS`) + duplicate prevention | Done |
| BL-09 | Should | M | Custom Sections & per-section visibility toggles | Done |
| BL-10 | Should | S | Drag-and-drop CV section reordering + click-to-edit sections on preview | Done |
| BL-11 | Should | S | Live 1-page A4 fit indicator (`ResizeObserver`) + Normal/Compact spacing toggle | Done |
| BL-12 | Should | M | Searchable skills inventory, category filter/priority, Visible/Inventory demarcation, persistent DB categories | Done |
| BL-13 | Should | S | Interactive bullet list editor + aligned Month/Year date pickers | Done |
| BL-14 | Should | M | Google (Gmail) OAuth 2.0 Sign-In + Account Settings modal (profile, password, delete) | Done |
| BL-15 | Should | S | OS-aware Light/Dark mode toggle | Done |
| BL-16 | Must | M | Security hardening (rate limiting, Multer `fileFilter`, URL sanitization, dev-only Swagger, graceful shutdown) | Done |
| BL-17 | Must | M | Automated 3-layer test suite (Unit, MongoDB Integration, Playwright E2E) + GitHub Actions CI/CD | Done |

---

## Next Up — v1.1 (Public Launch Polish)

| ID | Priority | Effort | Backlog Item | Rationale |
| --- | --- | --- | --- | --- |
| BL-18 | Must | M | **Forgot Password & Email Verification** (Resend / Postmark) | Essential for external users registering with email/password |
| BL-19 | Should | M | **HttpOnly Cookie Auth + Refresh Tokens** | Eliminates `localStorage` JWT XSS exposure for higher security |
| BL-20 | Should | S | **Tailor Undo / Snapshot History** | Lets users revert a Job Tailor pass in 1 click |
| BL-21 | Should | S | **Structured Logging (`pino`) & Health Check (`/api/health` with DB status)** | Improves production observability and uptime monitoring |
| BL-22 | Could | S | **Keyboard Shortcuts & Toast Notifications** | Faster editing feedback (`Cmd/Ctrl + S`, save confirmations) |

---

## Future — v2.0 (SaaS Growth & Differentiation)

| ID | Priority | Effort | Backlog Item | Rationale |
| --- | --- | --- | --- | --- |
| BL-23 | Should | L | **Job Application Tracker** (Company, URL, Status, linked CV snapshot) | Closes the loop between tailoring a CV and tracking interview outcomes |
| BL-24 | Should | M | **Optional AI Bullet Rewriter & Cover Letter Generator** | High-value paid-tier feature layered on top of deterministic tailoring |
| BL-25 | Could | M | **Multi-Template Gallery** (Clean Blue, Classic Executive, Minimalist Mono) | Broadens appeal across tech, consulting, finance, and design roles |
| BL-26 | Could | M | **Shareable Read-Only Public CV Links** (with recruiter view counter) | Enables organic sharing and viral product growth |
| BL-27 | Could | L | **PostgreSQL (Prisma + JSONB) Migration + Stripe Subscriptions** | Enables relational analytics, shared cross-CV blocks, and monetization |
