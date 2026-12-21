# Backend Folder Structure (`cv-builder-server`)

Built with **Node.js, Express 5, TypeScript, Mongoose, and Zod**. TypeScript compiles `src/` cleanly to `build/` (`rootDir: "./src"`, `outDir: "./build"`).

```text
cv-builder-server/
├── .env.example                 # Required environment variable template
├── package.json                 # Scripts: dev, build, start, test, lint, tsc
├── tsconfig.json                # Strict TS config (rootDir: ./src, outDir: ./build)
└── src/
    ├── index.ts                 # createApp() factory, Helmet, CORS, rate limiters, Swagger (dev-only), graceful shutdown
    ├── types.ts                 # Shared TypeScript interfaces & Zod-inferred DTO types
    ├── utils.ts                 # Zod schemas (Auth, CV, SafeUrlString, TailorRequest, CustomSection, etc.)
    ├── bcrypt.d.ts              # Ambient type declarations for bcrypt
    ├── utils/
    │   └── config.ts            # Env loading (PORT, MONGODB_URI, JWT_SECRET, GOOGLE_CLIENT_ID, CLIENT_ORIGIN) + connectDB()
    ├── middleware/
    │   ├── auth.ts              # requireAuth JWT middleware & AuthenticatedRequest type
    │   └── auth.test.ts         # Unit tests for JWT middleware & Zod URL/request validation
    ├── models/
    │   ├── user.ts              # Mongoose User model (local + Google OAuth, passwordHash stripped in toJSON)
    │   ├── cv.ts                # Mongoose CV model (nested subdocuments, experience variants, customSections, sectionOrder)
    │   └── skillsCategory.ts    # Per-user persistent SkillsCategory model
    ├── routes/
    │   ├── auth.ts              # /api/auth (register, login, google, me)
    │   ├── cv.ts                # /api/cvs (CRUD, import, duplicate, tailor, meta, reorder, bold-batch, switch-version)
    │   ├── user.ts              # /api/users/me (profile update, password change, cascading account delete)
    │   ├── skillsCategory.ts    # /api/skillsCategories (per-user GET/POST)
    │   └── api.integration.test.ts # Full HTTP + MongoDB integration suite
    └── services/
        ├── cvService.ts         # Owner-scoped MongoDB CV operations
        ├── userService.ts       # User CRUD helpers
        ├── skillsCategoryService.ts # Per-user MongoDB category queries & upsert
        ├── tailorService.ts     # Deterministic Job-Ad Tailoring Engine
        ├── tailorService.test.ts
        ├── cvImportService.ts   # PDF/DOCX/TXT text extraction & heuristic CV parser
        └── cvImportService.test.ts
```

## Key Conventions

- **App Factory Pattern**: `createApp()` in `src/index.ts` is exported separately from `app.listen()` (guarded by `if (require.main === module)`), enabling zero-port-conflict integration tests.
- **Dev Workflow**: `npm run dev` uses `ts-node-dev --respawn --transpile-only` for fast reloads without transient multi-file save errors; `npm run build` / `npm test` runs full strict `tsc`.
