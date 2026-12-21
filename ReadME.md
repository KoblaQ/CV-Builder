# TailorCV — Smart Job-Tailored CV Builder

**TailorCV** is a full-stack multi-user SaaS web application built to take the friction out of customizing resumes for every job application. Instead of manually maintaining dozens of disconnected Word/PDF files, you keep a structured **Master CV** and paste any job advertisement to automatically adapt your resume to the role.

---

## Why I Built This

Applying across overlapping roles (such as **Software Engineering** and **Product Management**) requires highlighting different skills, framing the same work experience around different outcomes, and surfacing the most relevant projects. TailorCV automates that workflow while keeping you in full control of a clean, ATS-friendly, one-page A4 resume.

---

## Key Features

### Job-Ad Tailoring & ATS Optimization
- **Job Ad Scanner**: Paste any job description to calculate a keyword match score, highlight matching skills, and surface missing keywords from the ad.
- **ATS Skill Wording Adaptation**: Automatically adapts skill spelling to match strict ATS wording in the job ad (e.g., `Node.js` → `NODEJS`, `PostgreSQL` → `Postgres`) and lets you choose or add custom variations per skill without creating duplicates.
- **Multi-Variant Work Experience**: Store multiple role-specific bullet sets inside the same job entry (e.g., *Software Engineering* vs. *Product Management*). Job Tailor scores each variant against the job ad and switches to the strongest match automatically.
- **Project Prioritization**: Ranks and selects projects based on tech stack and keyword overlap with the job ad (e.g., prioritizing Python projects for Python roles).

### Interactive CV Studio & Export
- **Import Existing CV**: Upload a `.pdf`, `.docx`, or `.txt` resume (or paste text) to automatically parse contact info, summary, experience, skills, education, and languages into an editable CV.
- **Live A4 Preview & Click-to-Edit**: Real-time A4 resume preview where clicking any section jumps straight to its editor, and dragging sections reorders the CV layout (e.g., moving *Skills* directly under *Profile*).
- **1-Page Fit Indicator & Density Toggle**: Live measurement of A4 page usage (`Fits 1 Page` vs. `Spills to Page 2`) with a **Normal / Compact** spacing toggle and distraction-free **1-Page View**.
- **Clean Print-to-PDF Export**: Dedicated `@media print` stylesheet with `@page { margin: 0 }` so exported PDFs contain only the formatted A4 CV—no toolbars, dates, or browser URLs.
- **Custom Sections & Visibility Controls**: Add custom sections (e.g., *Volunteering*, *Publications*, *Awards*) or hide any built-in section from both preview and PDF export.
- **Searchable Skills Inventory**: Live search across skills and variations, category filtering, category prioritization, and alphabetical visible/inventory separation.
- **Light & Dark Mode**: Follows OS color-scheme preference by default with manual toggle support.

### Multi-User Accounts & Security
- **Authentication**: Email/password registration and login (`bcrypt` + JWT) plus **Sign in with Google (Gmail)** using server-side Google ID token verification (`google-auth-library`).
- **Account Management**: Update profile details, change password, or permanently delete your account (with cascading deletion of all CVs and custom skill categories).
- **Security Hardening**: Per-user tenant isolation on all CV/category queries, Zod request validation, `helmet` security headers, tiered rate limiting (auth, API, and file uploads), Multer file-type/size validation (5 MB cap), and `javascript:`/`data:` URL sanitization.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Axios, Lucide Icons |
| **Backend** | Node.js, Express 5, TypeScript, Zod, Mongoose |
| **Database** | MongoDB (Atlas / local MongoDB) |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcrypt`, `google-auth-library`, `helmet`, `express-rate-limit` |
| **File Parsing** | `multer`, `pdf-parse`, `mammoth` (DOCX) |
| **Testing & CI/CD** | Node Test Runner (`node:test`), Playwright E2E (Chromium), GitHub Actions |

---

## Project Structure

```text
CV-Builder/
├── .github/workflows/ci.yml   # GitHub Actions CI/CD (Backend + MongoDB, Lint/Build, Playwright E2E)
├── cv-builder-server/         # Express + TypeScript REST API
│   └── src/
│       ├── index.ts           # App factory, security middleware, graceful shutdown
│       ├── middleware/        # JWT auth middleware & unit tests
│       ├── models/            # Mongoose schemas (User, CV, SkillsCategory)
│       ├── routes/            # Auth, CV CRUD/Tailor/Import, User, SkillsCategory routes + integration tests
│       └── services/          # Tailor engine, CV parser/importer, CV/User services + unit tests
└── cv-builder-client/         # React + TypeScript + Tailwind SPA
    ├── e2e/                   # Playwright E2E test suite
    └── src/
        ├── components/        # Auth, Layout (Navbar, Modals), Tailor, Editor, Preview
        └── services/          # Axios API client, Auth & CV services
```

---

## Testing & CI/CD

The repository includes an automated 3-stage **GitHub Actions** pipeline ([.github/workflows/ci.yml](.github/workflows/ci.yml)) triggered on every push and pull request to `main`:

1. **Backend CI (`backend-ci`)**: Runs TypeScript compilation, unit tests (tailoring engine, ATS wording adaptation, CV import parser, auth/security middleware), and full HTTP API integration tests against a live `mongo:7` service container.
2. **Frontend CI (`frontend-ci`)**: Runs ESLint and verifies the TypeScript + Vite production build.
3. **Playwright E2E (`e2e-playwright`)**: Launches headless Chromium against the built frontend and verifies end-to-end user journeys (login, job tailoring, live skill search/demarcation, dark mode, 1-page view, and account settings).

### Running Tests Locally

```bash
# Backend unit & security tests
cd cv-builder-server
npm test

# Backend tests including live MongoDB integration suite
TEST_MONGODB_URI=mongodb://127.0.0.1:27017/cvBuilderTest npm test

# Frontend lint & production build
cd cv-builder-client
npm run lint && npm run build

# Playwright E2E tests
cd cv-builder-client
npx playwright install chromium
npm run test:e2e
```

---

## Local Setup

### Prerequisites
- Node.js 20+
- npm
- MongoDB (local instance or MongoDB Atlas)

### 1. Clone & Install

```bash
git clone https://github.com/KoblaQ/CV-Builder.git
cd CV-Builder

cd cv-builder-server && npm install
cd ../cv-builder-client && npm install
```

### 2. Configure Environment Variables

Copy the example files and fill in your values:

- **Backend** (`cv-builder-server/.env`, see `cv-builder-server/.env.example`):
  ```env
  PORT=3000
  MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/cvBuilder?retryWrites=true&w=majority
  USER_SALT_ROUNDS=10
  JWT_SECRET=your-strong-random-secret
  CLIENT_ORIGIN=http://localhost:5173
  GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
  ```
- **Frontend** (`cv-builder-client/.env`, see `cv-builder-client/.env.example`):
  ```env
  VITE_API_BASE_URL=http://localhost:3000/api
  VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
  ```

### 3. Run Development Servers

```bash
# Terminal 1 — Backend (http://localhost:3000)
cd cv-builder-server
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd cv-builder-client
npm run dev
```

Open [http://localhost:5173](http://localhost:5173), create an account (or sign in with Google), and click **Sample CV** or **Import CV** to try out the Job Tailor workspace.
