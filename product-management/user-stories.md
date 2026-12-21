# Epics & User Stories

All user stories follow the format **As a [persona], I want [capability], so that [value]** with testable `Given / When / Then` acceptance criteria.

---

## Epic 1: Multi-User Authentication & Account Lifecycle

### US-1.1: Email & Password Registration
> As a new user, I want to create an account with my name, email, and password, so that my CVs are saved privately across sessions.

**Acceptance Criteria:**
- **Given** a valid first name, last name, unique email, and password (≥ 8 chars), **When** I submit the registration form, **Then** my account is created with a `bcrypt`-hashed password, a starter `Master CV` is created automatically, and I am signed in.
- **Given** an email already registered, **When** I submit the form, **Then** the API returns `409 Conflict` with a clear error message.

### US-1.2: Sign In with Google (Gmail)
> As a job seeker with a Gmail account, I want to sign in with one click using Google, so that I don't have to remember another password.

**Acceptance Criteria:**
- **Given** a valid Google ID token from Google Identity Services, **When** the client sends it to `POST /api/auth/google`, **Then** the server verifies the token with Google's public keys, signs the user in (linking to an existing email or creating a new account + `Master CV`), and returns a session JWT.

### US-1.3: Account Settings & Permanent Deletion
> As a logged-in user, I want to edit my profile details, change my password, or delete my account, so that I control my personal data.

**Acceptance Criteria:**
- **Given** I click my user pill in the top-right header, **When** I open Account Settings, **Then** I can update my name, email, and phone, change my password (after verifying current password), or delete my account by typing `DELETE`.
- **Given** I confirm account deletion, **When** `DELETE /api/users/me` succeeds, **Then** my user record, all CVs, and all custom skill categories are permanently removed and I am signed out.

---

## Epic 2: Master CV Authoring, Import & Organization

### US-2.1: Import Existing CV (PDF / DOCX / TXT)
> As a user with an existing resume, I want to upload my PDF or DOCX file, so that TailorCV pre-populates my profile without manual retyping.

**Acceptance Criteria:**
- **Given** a `.pdf`, `.docx`, or `.txt` file ≤ 5 MB, **When** I upload it via **Import CV**, **Then** the server extracts text, parses contact info, summary, experience, skills, education, and languages, and creates a new editable CV without modifying my existing CVs.
- **Given** an unsupported file type (e.g., `.exe`, `.png`), **When** I attempt to upload it, **Then** the server rejects it with `400 Bad Request`.

### US-2.2: Manage Work Experience & Role Variants
> As a multi-track candidate (e.g., Software Engineer + Product Manager), I want to store different bullet-point variants under the same job, so that I can highlight different achievements depending on the target role.

**Acceptance Criteria:**
- **Given** a work experience entry, **When** I open the **Edit** modal, **Then** I can pick Start/End dates via aligned Month/Year dropdowns (with a `Present` checkbox) and edit, reorder, add, or delete individual bullet points with full text visible.
- **Given** I open the **Variants** drawer on an experience card, **When** I add a `Product Management` variant with PM keywords and bullets, **Then** I can switch between variants manually or let Job Tailor select the best one automatically.

### US-2.3: Searchable, Categorized Skills Inventory with ATS Variations
> As a user with a growing list of technical and product skills, I want to search, filter by category, and manage ATS spelling variations, so that I can maintain my skills quickly without duplicates.

**Acceptance Criteria:**
- **Given** I open the **Skills** tab, **When** I type in the search bar, **Then** the list filters live across skill names, categories, and variations, displaying **Visible on CV** skills alphabetically at the top followed by a clear demarcation before **Hidden / Inventory Skills**.
- **Given** I want to add a skill, **When** I click **+ Add Skill**, **Then** the form opens with a category dropdown (including `+ Add new category...` persisted to MongoDB) and blocks duplicate skill names.
- **Given** a skill like `Node.js`, **When** I select or add a variation like `NodeJS`, **Then** the canonical skill name (`Node.js`) remains visible in my editor list while the CV displays `NodeJS`, and collisions with other distinct skills are blocked.

### US-2.4: Custom Sections & Section Visibility
> As a candidate with unique credentials (e.g., Volunteering, Publications, Awards), I want to add custom sections or hide built-in sections, so that my CV fits my background.

**Acceptance Criteria:**
- **Given** I open the **Sections** tab, **When** I hide a built-in section (e.g., `Projects`), **Then** it disappears from both the live preview and the exported PDF.
- **Given** I add a custom section (e.g., `Volunteering`) with items, **When** it is visible, **Then** it renders in the A4 preview and PDF using the same typography as built-in sections.

---

## Epic 3: Job-Ad Tailoring Engine

### US-3.1: Scan & Tailor CV to a Pasted Job Ad
> As an applicant, I want to paste a job advertisement and click one button, so that my CV automatically emphasizes matching skills, selects the right experience variant, and prioritizes relevant projects.

**Acceptance Criteria:**
- **Given** a job description (≥ 20 chars), **When** I click **Scan & Tailor CV**, **Then**:
  - Matched skills are emphasized (`isBold: true`) and adapted to the exact ATS spelling in the job ad (while unmatched skills remain visible).
  - Each multi-variant work experience switches to its highest-scoring variant.
  - Relevant projects are ranked to the top and selected while non-matching projects are hidden.
  - A Tailoring Report displays Match Score (%), Matched Skills, Missing Keywords (with 1-click `+ Add`), Experience Switches, and Project Rankings.

### US-3.2: Toggle Remembered Job-Ad Bold Skills
> As a user reviewing my tailored CV, I want to toggle emphasis on/off for only the skills matched by my last job ad, so that I can compare how the CV looks without losing my manual overrides.

**Acceptance Criteria:**
- **Given** Job Tailor emphasized `N` skills, **When** I uncheck the job-ad emphasis toggle, **Then** only those `N` remembered skills are unbolded via `PUT /api/cvs/:cvId/skills/bold-batch`, and re-checking restores them immediately.

---

## Epic 4: Live A4 Preview, Fit Indicator & Clean PDF Export

### US-4.1: Click-to-Edit & Drag-and-Drop Section Reordering
> As a user refining my CV layout, I want to click any section on the CV preview to edit it and drag sections up or down, so that I can customize section order visually.

**Acceptance Criteria:**
- **Given** I am viewing the General CV preview, **When** I click the `EXPERIENCE` block, **Then** the left editor switches to the `Experience` tab.
- **Given** I drag `SKILLS` above `EXPERIENCE`, **When** I drop it, **Then** `sectionOrder` updates optimistically, persists to MongoDB via `PUT /api/cvs/:id/meta`, and is preserved in PDF export.

### US-4.2: 1-Page Fit Indicator & Clean Print-to-PDF
> As an applicant submitting a 1-page resume, I want to know whether my CV fits on one A4 page and export a clean PDF without browser headers, URLs, or edit buttons.

**Acceptance Criteria:**
- **Given** my CV content changes, **When** the A4 preview resizes, **Then** a live badge shows `Fits 1 Page (X%)` or `Spills to Page 2 (X%)`, and toggling **Spacing: Compact** tightens padding/line-height.
- **Given** I click **Export PDF** (from either the main workspace or **1-Page View**), **When** the print dialog opens, **Then** only the single A4 CV renders—with no navbar, editor panel, date, page title, or `localhost` URL.
