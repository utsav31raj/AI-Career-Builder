# Career Hub — AI Job Application Assistant

A personal hub for job seekers to manage their professional profile, resume, and career details in one clean, organized workspace.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/app run dev` — run the frontend (port 23863)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string (auto-provisioned by Replit)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui (artifact: `artifacts/app`)
- API: Express 5 (artifact: `artifacts/api-server`)
- DB: PostgreSQL + Drizzle ORM
- Auth: JWT (bcrypt password hashing, jsonwebtoken)
- File uploads: multer (PDF resumes stored in `artifacts/api-server/uploads/`)
- PDF parsing: pdf-parse (externalized from esbuild, loaded via createRequire)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle table definitions (users, profiles, resumes, resume_analyses)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/lib/auth.ts` — JWT sign/verify + requireAuth middleware
- `artifacts/api-server/src/lib/resumeParser.ts` — rule-based PDF text extraction (regex)
- `artifacts/api-server/uploads/` — uploaded resume PDFs
- `artifacts/app/src/pages/` — React pages (login, register, dashboard, profile, resume, analysis)
- `artifacts/app/src/contexts/AuthContext.tsx` — JWT auth state management

## Database Schema

- `users` — id, email, password_hash, name, created_at, updated_at
- `profiles` — id, user_id (FK), name, email, phone, linkedin_url, github_url, portfolio_url, location, graduation_year, skills (text[]), updated_at
- `resumes` — id, user_id (FK), filename (server filename), original_name, uploaded_at
- `resume_analyses` — id, user_id (FK unique), extracted_text, name, email, phone, skills (text[]), education (jsonb), experience (jsonb), projects (jsonb), certifications (text[]), completeness_score, suggestions (text[]), analyzed_at
- `jobs` — id, external_id (unique), company_name, job_title, location, employment_type, remote_status, description, apply_url, source, date_posted, date_collected, is_active
- `job_bookmarks` — id, user_id (FK), job_id (FK), bookmarked_at (unique compound index on user_id+job_id)

## Architecture decisions

- JWT auth stored in localStorage; `setAuthTokenGetter` from `@workspace/api-client-react` injects it into all API calls automatically
- Resume upload uses native `fetch` with `FormData` (not generated hook) because multipart/form-data + custom auth headers require special handling
- Supabase was requested but not used — Replit's built-in PostgreSQL + JWT auth is more integrated and supports rollback
- Resume files stored on disk in `artifacts/api-server/uploads/` keyed by `resume_{userId}_{timestamp}.pdf`; old file is deleted on re-upload
- Profile is upserted (create-or-update) on PUT — no separate create endpoint needed
- pdf-parse v2 uses ESM-only exports; externalized from esbuild bundle, loaded at runtime via `createRequire` to avoid bundling issues
- Resume analysis is stored in `resume_analyses` table with upsert (one row per user); triggered manually via POST /resume/analyze

## Product (Milestone 1)

- User signup and login with JWT authentication
- Profile page: save name, email, phone, LinkedIn, GitHub, portfolio URL, location, graduation year, skills
- Resume upload: drag-and-drop PDF upload, view and download current resume
- Dashboard: profile completeness indicator, resume status, skills summary, all saved details at a glance

## Product (Milestone 2 — Resume Intelligence)

- POST /resume/analyze — parses uploaded PDF, runs regex extraction, stores structured results
- GET /resume/analysis — retrieves stored analysis
- Extracts: name, email, phone, skills (matched against 100+ known tech skills), education (degree/institution/year), work experience (company/title/bullets), projects (name/description/tech), certifications
- Profile completeness score (0–100%) with per-field breakdown
- Improvement suggestions based on missing/thin sections
- Resume Analysis page (`/analysis`) in the sidebar with animated score ring, section cards, and suggestions panel

## Product (Milestone 3 — Job Discovery Engine)

- Greenhouse integration: fetches jobs from public Greenhouse boards for 16 companies
- Lever integration: fetches jobs from public Lever boards for 10 companies
- `POST /api/jobs/fetch` — fetches all companies in parallel, upserts into `jobs` table
- `GET /api/jobs` — search/filter (keyword, location, remoteStatus, company, source) + pagination
- `GET /api/jobs/bookmarks` — user's saved jobs
- `GET /api/jobs/:id` — single job detail with isBookmarked
- `POST /api/jobs/:id/bookmark` / `DELETE /api/jobs/:id/bookmark` — bookmark toggle
- Jobs page (`/jobs`) with search, filter panel, job cards grid, detail dialog, pagination
- Bookmarks view toggle on the Jobs page
- Remote status auto-detection from location strings (remote/hybrid/onsite)

## Milestone Roadmap

- **Milestone 1** (complete): Auth, profile management, resume upload, dashboard
- **Milestone 2** (complete): Resume PDF parsing, structured data extraction, completeness scoring, analysis page
- **Milestone 3** (complete): Job discovery — Greenhouse + Lever integration, job DB, bookmarking, filtering, pagination
- **Milestone 4** (future): AI scoring / cover letter generation

## User preferences

- Node.js/Express backend (not FastAPI/Python)
- Modular architecture for adding AI scoring and automation later
- No paid AI services — open-source / rule-based parsing only

## Gotchas for Job Discovery

- Job routes ordering matters: `/jobs/bookmarks` and `/jobs/fetch` MUST be registered before `/jobs/:id` in Express
- `req.params.id` from Express typed as `string | string[]` in some versions — use `req.params["id"] as string`
- Greenhouse API: `https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true`; Lever: `https://api.lever.co/v0/postings/{slug}?mode=json`
- Remote status is auto-detected from location strings; "remote"/"anywhere"/"wfh" → remote, "hybrid" → hybrid, else → onsite
- Job descriptions from Greenhouse are raw HTML — rendered with `dangerouslySetInnerHTML` in the detail dialog

## Gotchas

- Always run `pnpm --filter @workspace/db run push` after schema changes
- Re-run `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI spec change
- bcrypt requires build approval — already added to `onlyBuiltDependencies` in `pnpm-workspace.yaml`
- Resume upload endpoint is NOT in codegen (multipart causes TS2308 collision with File/Blob types); use native fetch directly
- pdf-parse MUST remain in the `external` array in `artifacts/api-server/build.mjs` — it's an ESM-only package that can't be bundled by esbuild
- `useGetMe` in AuthContext requires `queryKey: getGetMeQueryKey()` in query options (post-codegen the type requires it)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
