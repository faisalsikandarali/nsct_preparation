# Project Memory & Context — nsctpreparation

## Overview
**nsctpreparation** is a full-stack **HEC National Skill Competency Test (NSCT)** preparation platform. It features subject-wise MCQs, weighted timed mocks, a speed-and-accuracy Top 10 rankings leaderboard, user mastery tracking, blogs, contact submissions, and an Admin Control Center.

---

## Architecture & Directory Structure

- `docker-compose.yml` — MySQL 8.0 service (`nsctpreparation-mysql` on port `3306`, auto-loads `backend/database/schema.sql`).
- `backend/` — Express + TypeScript + `mysql2` REST API (`http://localhost:5000`).
  - `database/schema.sql` — Relational MySQL DDL with 10 tables: `users`, `categories`, `mcqs`, `attempts`, `user_area_progress`, `rankings`, `ads`, `contacts`, `blogs`, `site_pages`.
  - `data/nsct-db.json` — Local JSON fallback store used automatically when MySQL is offline/unavailable.
  - `src/server.ts` — Express app setup (`helmet`, `cors`, `cookie-parser`, `express.json`, `/api` rate limiter, `/health` endpoint, `initDatabase()`).
  - `src/db/mysql.ts` — MySQL connection pool, auto-creates database & tables on startup, and seeds initial data (`seedIfEmpty`). Falls back gracefully (`dbConnected = false`) if MySQL is unreachable.
  - `src/repositories/nsctRepository.ts` & `src/repositories/localStore.ts` — Dual-mode data access layer: switches between parameterized MySQL queries and `data/nsct-db.json` based on `getDbStatus().connected`.
  - `src/controllers/nsctController.ts` — Business logic for Auth, Practice/Mocks, Rankings, Dashboard, Blogs, Site Pages, Contact, and Admin CRUD.
  - `src/middleware/auth.ts` — JWT extraction (Bearer header or `nsctprep_session` HttpOnly cookie), `authenticate`, `optionalAuthenticate`, `requireRole(...roles)`, and `authLimiter` (20 req / 15 min).
  - `src/utils/security.ts` — `scrypt` password hashing, `jsonwebtoken` signing/verification (2h TTL), and in-memory `revokedTokens` JTI blacklist on logout.
  - `src/routes/api.ts` — REST endpoints mounted under `/api`.
- `frontend/` — Next.js 14 (App Router) + React 18 + Tailwind CSS + Framer Motion + Lucide Icons (`http://localhost:3000`).
  - `src/app/` — App Router pages:
    - `/` (`page.tsx`) — Landing page (`HeroBannerValueProposition`, `BentoFeatureSection`, `FinalCtaSection`)
    - `/syllabus`, `/practice`, `/rankings`, `/dashboard`, `/exam-guide`, `/blog`, `/blog/[slug]`, `/contact`, `/privacy`, `/login`, `/signup`, `/admin`
  - `src/components/providers/AuthProvider.tsx` — Client auth context syncing `localStorage` (`nsctprep_token`, `nsctprep_user`) and HttpOnly cookie via `/api/v1/auth/me`.
  - `src/lib/api-client.ts` — Typed `fetch` wrapper (`NEXT_PUBLIC_API_URL`, default `http://localhost:5000/api`) with `credentials: 'include'`.
  - `src/types/nsct.ts` — Shared TypeScript interfaces.

---

## Key Working Details

### Database Dual-Mode (MySQL + Local File Fallback)
- On startup, `initDatabase()` attempts to connect to MySQL (`MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`).
- If MySQL succeeds, it ensures all 10 tables exist and seeds default users, categories, MCQs, ads, blogs, and the `privacy` page if empty.
- If MySQL fails, `dbConnected` stays `false` and `nsctRepository.ts` transparently reads/writes `backend/data/nsct-db.json` via `localStore.ts`.
- `/health` reports `databaseMode: 'mysql' | 'local-file'`.

### Authentication & Security
- Passwords hashed with Node `crypto.scryptSync` + 16-byte random salt (`salt:hash`).
- Login lockout after `5` failed attempts for `5` minutes (`MAX_FAILED_LOGINS = 5`, `LOCKOUT_MS = 300000`).
- JWTs signed with `JWT_SECRET` (ephemeral random secret in dev if unset; >=32 chars required in production) and sent both in JSON response and as `nsctprep_session` cookie.
- RBAC roles: `'student'` and `'admin'`.

### API Endpoints (`/api`)
- **Public:** `GET /site-data`, `GET /v1/syllabus`, `GET /v1/questions`, `GET /v1/rankings` (optional auth for `myRank`), `GET /v1/ads`, `GET /v1/blogs`, `GET /v1/blogs/:slug`, `GET /v1/pages/:slug`, `POST /v1/contact`.
- **Auth:** `POST /v1/auth/signup`, `POST /v1/auth/login`, `POST /v1/auth/logout`, `GET /v1/auth/me`.
- **Student (Authenticated):** `POST /v1/attempts`, `GET /v1/dashboard`.
- **Admin (`requireRole('admin')`):** `GET /v1/admin/overview`, `POST /v1/admin/mcqs/bulk`, `DELETE /v1/admin/mcqs/:id`, `POST/PATCH/DELETE /v1/admin/categories`, `PATCH /v1/admin/users/:id/role`, `POST/PATCH/DELETE /v1/admin/ads`, `DELETE /v1/admin/rankings/:userId`, `DELETE /v1/admin/contacts/:id`, `POST/PATCH/DELETE /v1/admin/blogs`, `PUT /v1/admin/pages/:slug`.

### Design System (Warm Terracotta)
- Background: `#FAF6F0`, Surface: `#FFFFFF`, Ink: `#1C1917`, Muted: `#57534E`, Accent: `#EA580C` (hover `#C2410C`), Teal: `#0D9488`, Danger: `#DC2626`.
- Fonts: `Syne` (heading), `Work Sans` (body), `JetBrains Mono` (mono).

---

## Local Development & Demo Accounts
- **MySQL (optional via Docker):** `docker compose up -d`
- **Backend (`http://localhost:5000`):** `cd backend && npm run dev`
- **Frontend (`http://localhost:3000`):** `cd frontend && npm run dev`
- **Demo Accounts:**
  - Student: `student@nsctpreparation.com` / `Student@123`
  - Admin: `muhammadfaisal013612@gmail.com` / `Muhammad786@@`
