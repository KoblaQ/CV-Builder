# Authentication & REST API Design

All protected routes require an `Authorization: Bearer <jwt>` header verified by `requireAuth` (`src/middleware/auth.ts`), which attaches `req.userId` and `req.userEmail`.

---

## 1. Authentication (`/api/auth`)

Rate-limited to **20 requests / 15 minutes** on `login`, `register`, and `google`.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Validates `firstName`, `lastName`, `email`, `password` (min 8 chars) via Zod; hashes password with `bcrypt`; creates user + starter `Master CV`; returns `201 { token, user }`. Returns `409` on duplicate email. |
| `POST` | `/api/auth/login` | Public | Verifies email + `bcrypt.compare`. Rejects Google-only accounts without a local password with a clear message. Returns `200 { token, user }`. |
| `POST` | `/api/auth/google` | Public | Accepts `{ credential }` (Google Identity Services ID token), verifies cryptographically with `OAuth2Client.verifyIdToken` against `GOOGLE_CLIENT_ID`, links or creates user + starter `Master CV`, returns `200 { token, user }`. |
| `GET` | `/api/auth/me` | Bearer JWT | Returns current authenticated user profile (`id`, `firstName`, `lastName`, `email`, `phone`). |

---

## 2. User Account Management (`/api/users`)

All routes require `requireAuth` and operate strictly on `req.userId`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/users/me` | Fetch current user record. |
| `PUT` | `/api/users/me` | Update `firstName`, `lastName`, `email` (with uniqueness check -> `409` on conflict), and `phone`. |
| `PUT` | `/api/users/me/password` | Verify `currentPassword` (if local password exists), hash `newPassword` (min 8 chars), and save. |
| `DELETE` | `/api/users/me` | Permanently deletes all CVs and `SkillsCategory` docs owned by `req.userId`, then deletes the user (`204`). |

---

## 3. CV Management & Tailoring (`/api/cvs`)

All routes require `requireAuth` and enforce ownership (`{ _id, user: req.userId }`).

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/cvs` | List all CVs belonging to the authenticated user (newest updated first). |
| `GET` | `/api/cvs/:id` | Fetch a single CV owned by the user (`404` if not found or owned by another user). |
| `POST` | `/api/cvs` | Create a new CV (validated via `NewCvDataEntrySchema`). |
| `POST` | `/api/cvs/import` | Rate-limited (`15 / 15 min`). Accepts `multipart/form-data` (`file`: `.pdf`, `.docx`, `.txt`, max 5 MB) or `{ rawText, cvName }`. Extracts and parses into a new structured CV (`201 { cv, summary }`). |
| `POST` | `/api/cvs/:id/duplicate` | Deep-clones an existing CV under a new name (`201`). |
| `POST` | `/api/cvs/:id/tailor` | Runs `analyzeAndTailorCv` against `{ jobDescription, jobTitle?, applyChanges?, maxProjects? }`. Updates CV in MongoDB when `applyChanges: true` and returns `{ cv, report }`. |
| `PUT` | `/api/cvs/:id/meta` | Updates `cvName`, `targetJobTitle`, `sectionVisibility`, and/or `sectionOrder`. |
| `PUT` | `/api/cvs/:cvId/personalInfo` | Updates the `personalInfo` subdocument. |
| `PUT` | `/api/cvs/:cvId/skills/bold-batch` | Batch-toggles `isBold` on a specific list of `skillIds` (used for the remembered job-ad bold toggle). |
| `PUT` | `/api/cvs/:cvId/workExperience/:expId/switch-version` | Switches a work experience's `activeVersionId`, `position`, and `jobDescription` to a stored variant. |
| `PUT` | `/api/cvs/:cvId/:section/reorder` | Reorders items in `workExperience`, `projects`, `skills`, or `education` by `orderedIds[]`. |
| `PUT` | `/api/cvs/:cvId/:section` | Appends a validated item to an array section (`aboutMe`, `workExperience`, `education`, `skills`, `projects`, `languages`, `certificates`, `customSections`). |
| `PUT` | `/api/cvs/:cvId/:section/:itemId` | Updates a single item inside an array section. |
| `DELETE` | `/api/cvs/:cvId/:section/:itemId` | Removes a single item from an array section. |
| `DELETE` | `/api/cvs/:id` | Deletes a CV (`204`). |

---

## 4. Skill Categories (`/api/skillsCategories`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/skillsCategories` | Bearer JWT | Lists custom skill categories persisted in MongoDB for `req.userId`. |
| `POST` | `/api/skillsCategories` | Bearer JWT | Upserts a custom skill category for `req.userId` (`201`). |
