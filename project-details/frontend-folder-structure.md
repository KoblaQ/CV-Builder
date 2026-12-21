# Frontend Folder Structure (`cv-builder-client`)

Built with **React 19, TypeScript, Vite, Tailwind CSS v4, Axios, and Lucide Icons**.

```text
cv-builder-client/
├── .env.example                 # VITE_API_BASE_URL, VITE_GOOGLE_CLIENT_ID
├── index.html                   # App entry HTML
├── playwright.config.ts         # Playwright E2E config (Chromium + Vite preview webServer)
├── vite.config.ts               # React + @tailwindcss/vite + /api dev proxy
├── e2e/
│   └── cv-builder.spec.ts       # Playwright E2E user journey tests
└── src/
    ├── main.tsx                 # React root mounting + index.css import
    ├── index.css                # Tailwind v4 (@custom-variant dark), theme tokens, A4 paper & @media print rules
    ├── constants.ts             # apiBaseUrl (VITE_API_BASE_URL fallback to localhost:3000/api)
    ├── types.ts                 # Frontend TypeScript types mirroring server DTOs
    ├── App.tsx                  # Auth session restore, theme sync, CV workspace, preview/editor state
    ├── data/
    │   └── sampleCv.ts          # Multi-role sample CV generator (Software Eng + PM)
    ├── services/
    │   ├── api.ts               # Axios instance, Bearer JWT interceptor, 401 session-expiry event
    │   ├── auth.ts              # register, login, loginWithGoogle, me, updateProfile, changePassword, deleteAccount
    │   └── cv.ts                # All CV REST API calls (CRUD, tailor, import, reorder, bold-batch, switch-version)
    └── components/
        ├── Auth/
        │   └── AuthPage.tsx     # Sign In / Register + Google Identity Services button
        ├── Layout/
        │   ├── Navbar.tsx       # Brand, CV switcher + actions underneath, 1-Page View, Export PDF, Theme toggle, User pill
        │   ├── CvModal.tsx      # Create / Duplicate / Delete CV modal
        │   ├── ImportCvModal.tsx # Upload PDF/DOCX/TXT or paste text modal
        │   └── AccountModal.tsx # Profile edit, Password change, and Delete Account modal
        ├── Tailor/
        │   └── JobTailorPanel.tsx # Job ad paste, sample ads, match score, gap keywords, job-ad bold toggle
        ├── Editor/
        │   ├── PersonalInfoEditor.tsx
        │   ├── AboutMeEditor.tsx      # Role-specific summaries + Edit modal
        │   ├── ExperienceEditor.tsx   # Drag-and-drop cards, interactive BulletListEditor, MonthYearPicker, Role Variants drawer
        │   ├── SkillsEditor.tsx       # Live search, category filter/priority, Visible/Inventory demarcation, ATS wording picker
        │   ├── ProjectsEditor.tsx     # Drag-and-drop projects + Edit modal
        │   ├── EducationMoreEditor.tsx # Education, Certifications, Languages + Edit modal
        │   ├── SectionsManager.tsx    # Built-in section visibility toggles + Custom Sections CRUD
        │   ├── BulletListEditor.tsx   # Auto-growing per-bullet editor with reorder & delete
        │   └── MonthYearPicker.tsx    # Aligned Month + Year dropdowns + Present toggle
        └── Preview/
            └── CvPreview.tsx    # Live A4 CV, click-to-edit sections, drag-and-drop section order, ResizeObserver 1-page fit
```

## Key Frontend Patterns

- **Dark Mode**: Uses Tailwind v4 `@custom-variant dark (&:where(.dark, .dark *));`. Defaults to `prefers-color-scheme: dark` and persists manual overrides in `localStorage`. The A4 `.cv-paper` stays crisp white in both themes so print output is always accurate.
- **Print-to-PDF**: `@media print` sets `@page { size: A4; margin: 0; }`, hides all `.no-print` UI chrome, expands section-focused previews to the full CV, and applies `12mm 15mm` padding directly on `.cv-paper`.
- **Single Source of Truth for Skill Emphasis**: `CvPreview` reads `skill.isBold` directly, so manual **`B`** toggles and batch Job-Ad toggles stay 100% in sync.
