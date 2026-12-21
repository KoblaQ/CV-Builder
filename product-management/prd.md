# Product Requirements Document (PRD): TailorCV

**Status:** v1.0 Shipped (Production MVP)  
**Product Type:** Multi-User B2C SaaS Web Application  
**Primary Goal:** Enable job seekers to tailor a single Master CV to any job advertisement in under 60 seconds and export an ATS-friendly, one-page PDF.

---

## 1. Problem Statement

Job seekers applying to competitive roles—especially hybrid candidates applying across related tracks (e.g., **Software Engineering** and **Product Management**)—spend 30–60 minutes per application manually editing resumes in Word, Google Docs, or Canva:
- Re-reading job ads to spot required keywords and exact ATS spellings (`Node.js` vs. `NodeJS`).
- Rewriting or swapping bullet points under the same job to emphasize engineering vs. product impact.
- Reordering or hiding projects so the most relevant stack appears first.
- Fighting broken formatting and accidental 1.1-page PDF spills.

Existing resume builders focus on static visual templates rather than **dynamic, job-driven tailoring**.

---

## 2. Target Personas

### Persona A: The Hybrid / Multi-Track Candidate (Primary)
- **Profile:** Software Engineer / Technical PM / Graduate applying to both technical and product/coordination roles.
- **Pain Points:** Maintains 4–6 conflicting CV files; forgets which achievements to highlight for PM vs. developer ads.
- **Need:** One Master CV with role-specific experience variants and automatic job-ad tailoring.

### Persona B: The High-Volume Active Applicant
- **Profile:** Developer or analyst applying to 15–30 jobs per week across slightly different tech stacks (Python, TypeScript, Cloud, Data).
- **Pain Points:** Tedious manual keyword matching and project reordering; worries about strict ATS parsers rejecting alternate spellings.
- **Need:** Fast paste-and-tailor workflow, ATS wording adaptation, and instant clean PDF export.

### Persona C: The First-Time Migrator
- **Profile:** Job seeker who already has a PDF/DOCX resume and does not want to retype their career history from scratch.
- **Need:** One-click existing CV import into structured, editable sections.

---

## 3. Value Proposition

> **Paste a job ad → TailorCV matches required skills, adapts ATS wording, selects the best-fitting experience variant, prioritizes relevant projects, and exports a clean 1-page A4 PDF.**

---

## 4. Scope: Goals & Non-Goals (v1.0)

### In Scope (v1.0)
- Multi-user accounts with Email/Password and Google (Gmail) Sign-In, plus full account management (profile edit, password change, account deletion).
- Multiple CVs per user (Create, Duplicate from Master CV, Rename, Delete, Import from PDF/DOCX/TXT).
- Deterministic Job-Ad Tailoring Engine (skill matching, ATS wording adaptation, experience variant switching, project prioritization, summary selection, and missing keyword gap detection).
- Live A4 CV Preview with click-to-edit sections, drag-and-drop section reordering, 1-page fit indicator, compact spacing toggle, and clean print-to-PDF export.
- Custom sections, section visibility controls, searchable/filterable skills inventory, and OS-aware Light/Dark mode.

### Out of Scope for v1.0 (Deferred to v1.1 / v2.0)
- Generative AI rewriting of bullets or cover letters (kept deterministic in v1.0 for speed, zero cost, and zero hallucinations).
- Subscription billing / Stripe paywalls.
- Job application CRM / Kanban tracker.
- Multiple visual CV templates beyond the core ATS-optimized A4 layout.

---

## 5. Functional Requirements

| ID | Area | Requirement |
| --- | --- | --- |
| FR-01 | Auth | Users can register/sign in via Email/Password or Google OAuth 2.0 and manage/delete their account. |
| FR-02 | Multi-CV | Each user starts with a `Master CV` and can create, duplicate, switch, and delete CVs. |
| FR-03 | CV Import | Users can upload `.pdf`, `.docx`, or `.txt` resumes (≤ 5 MB) or paste text to generate a structured CV. |
| FR-04 | Job Tailor | Pasting a job ad (≥ 20 chars) computes a match score, emphasizes matched skills, adapts ATS wording, switches work experience variants, ranks projects, and reports missing keywords. |
| FR-05 | Experience Variants | Any work experience entry can hold multiple named variants with role-specific titles, keywords, and bullet lists. |
| FR-06 | Skills Inventory | Skills stay visible by default, support searchable/filterable lookup, custom categories, per-skill emphasis (`B`), and ATS wording variations without duplicates. |
| FR-07 | Layout & Sections | Users can add/delete custom sections, hide built-in sections, and drag-and-drop sections directly on the live A4 preview. |
| FR-08 | Export & Fit | Real-time 1-page A4 fit indicator + Normal/Compact spacing toggle + clean print-to-PDF with no browser headers/footers. |

---

## 6. Non-Functional Requirements

- **Security & Privacy:** Strict per-user tenant isolation on all API queries; password hashing (`bcrypt`); tiered rate limiting; protocol-safe URL validation; `.env` secrets excluded from version control.
- **Performance:** Job-ad tailoring completes in `< 100 ms` server-side; live preview updates instantaneously on edit.
- **Accessibility & UX:** Responsive layout with mobile Edit/Preview switcher; OS-aware Light/Dark mode with high-contrast dark surfaces; real bullet lists and calendar-aligned date pickers.
- **Quality & Reliability:** Automated CI/CD running TypeScript compilation, ESLint, backend unit/security/MongoDB integration tests, and Playwright E2E tests on every PR.

---

## 7. Risks & Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Heuristic PDF/DOCX import misparses unusual resume layouts | Medium | Import always creates a *new* CV (never overwrites existing data) and opens directly in full edit mode for quick cleanup. |
| False-positive keyword matching (e.g. `Java` matching `JavaScript`) | High | Boundary-aware regex lookarounds + collision checks prevent cross-skill overwrites. |
| Browser print adds headers/footers or breaks onto 2 pages | High | `@page { margin: 0 }` strips browser chrome; live `ResizeObserver` 1-page fit badge + Compact mode alert users before export. |
| Users lose access if they forget local password | Medium | Google Sign-In reduces password reliance; email password-reset flow prioritized as top v1.1 item. |
