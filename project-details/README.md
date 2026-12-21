# TailorCV — Engineering Documentation

This folder contains the technical documentation, schemas, API contracts, and architectural decision records (ADRs) for **TailorCV**. It is intended as a quick-start reference for engineers onboarding onto the codebase or reviewing design trade-offs.

## Document Index

| Document | What It Covers |
| --- | --- |
| [architecture-and-decisions.md](./architecture-and-decisions.md) | High-level system architecture, data flow, security posture, and Architectural Decision Records (ADRs) |
| [auth-endpoint-design.md](./auth-endpoint-design.md) | Authentication flows (Email/Password + Google OAuth 2.0), JWT middleware, rate limiting, and full REST API reference |
| [cv-db-schema.md](./cv-db-schema.md) | MongoDB `CV` & `SkillsCategory` schemas, experience variants, ATS skill `displayName`, and custom sections |
| [user-db-schema.md](./user-db-schema.md) | MongoDB `User` schema, Google OAuth fields, password hashing, and cascading account deletion |
| [tailoring-and-import-engine.md](./tailoring-and-import-engine.md) | How the Job-Ad Tailoring Engine (boundary matching, ATS wording, variant scoring, project ranking) and PDF/DOCX CV Importer work |
| [backend-folder-structure.md](./backend-folder-structure.md) | Express + TypeScript server layout, module responsibilities, and request lifecycle |
| [frontend-folder-structure.md](./frontend-folder-structure.md) | React + Vite + Tailwind v4 client layout, state flow, print-to-PDF pipeline, and theming |
| [testing-and-cicd.md](./testing-and-cicd.md) | 3-layer test strategy (Unit, MongoDB API Integration, Playwright E2E) and GitHub Actions CI/CD pipeline |
