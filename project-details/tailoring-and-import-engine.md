# Job-Ad Tailoring Engine & CV Import Parser

## 1. Job-Ad Tailoring Engine (`cv-builder-server/src/services/tailorService.ts`)

`analyzeAndTailorCv(cv, { jobDescription, jobTitle?, maxProjects? })` is a pure, deterministic function that transforms a CV and returns `{ tailoredCv, report }`.

### Algorithm Steps

1. **Boundary-Aware Exact Matching (`findExactTermMatch`)**
   - Uses lookaround boundaries `(?<![a-z0-9_+#.])<term>(?![a-z0-9_+#.])` (case-insensitive) instead of `\b`.
   - Prevents false positives like `"java"` matching `"javascript"` or `"go"` matching `"good"`, while properly matching tech terms with punctuation (`C++`, `C#`, `.NET`, `Node.js`, `Next.js`, `CI/CD`, `UI/UX`).

2. **Skill Matching, Emphasis & ATS Wording Adaptation**
   - Checks each skill's `name`, `keywords`, and `ALIAS_GROUPS` (e.g. `['node.js', 'nodejs', 'node']`, `['postgresql', 'postgres']`) against the **original-case** job ad text.
   - All skills remain `isVisible: true` by default so tailoring never wipes out the user's skill inventory.
   - Matched skills receive `isBold: true` and have `displayName` updated to the **exact casing/spelling** found in the job ad (e.g., `Node.js` → `NODEJS`), guarded by a collision check so one skill never adopts another skill's canonical name.
   - Also scans against a curated `INDUSTRY_KEYWORDS` list to surface `missingKeywords` (skill gaps requested by the job ad that aren't on the CV yet).

3. **Work Experience Variant Selection**
   - For each work experience entry with `versions[]`:
     - `+4` per matched `version.keywords` entry
     - `+2` per meaningful token overlap in `version.position`
     - `+1` per meaningful token overlap in `version.jobDescription`
   - Selects the highest-scoring variant, updating `activeVersionId`, `position` (if overridden), and `jobDescription`.

4. **Project Prioritization & Filtering**
   - Scores each project: `+5` per matched `techStack` item, `+3` per matched `keywords` item, `+1` per meaningful token overlap in `name` + `description`.
   - Sorts projects descending by score (stable sort preserving original order on ties).
   - When at least one project matches, marks matching projects `isVisible: true` (up to `maxProjects`) and non-matching projects `isVisible: false`.

5. **Profile Summary (`aboutMe`) Selection**
   - Scores each role summary (`+6` exact role match, `+4` role token overlap, `+1` description token overlap) and toggles the highest-scoring summary visible.

---

## 2. Existing CV Import Parser (`cv-builder-server/src/services/cvImportService.ts`)

`POST /api/cvs/import` accepts either a file upload (`multer.memoryStorage()`, max `5 MB`, filtered to `.pdf`, `.docx`, `.txt`) or pasted `rawText`.

### Pipeline
1. **Text Extraction (`extractTextFromFile`)**:
   - `.pdf` → `PDFParse` (`pdf-parse` v2)
   - `.docx` → `mammoth.extractRawText`
   - `.txt` → UTF-8 buffer decode
2. **Heuristic Section Parser (`parseCvTextToData`)**:
   - Extracts contact metadata from the header (Name, Email, Phone, LinkedIn, GitHub).
   - Splits lines into logical sections by matching standard heading patterns (`PROFILE`, `EXPERIENCE`, `SKILLS`, `PROJECTS`, `EDUCATION`, `CERTIFICATIONS`, `LANGUAGES`).
   - Parses date ranges (`MM/YYYY – present`, `YYYY – YYYY`, `Mon YYYY – Mon YYYY`), joins wrapped bullet continuation lines, parses `Category: Skill · Skill` lines (and inline `Languages: English (native)`), and saves the result as a brand-new CV so existing CVs are never overwritten.
