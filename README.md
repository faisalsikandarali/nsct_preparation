# nsctpreparation — HEC NSCT Preparation Platform

Full-stack HEC National Skill Competency Test (**NSCT**) preparation platform with a **MySQL** relational database, **Warm Terracotta** design system, real speed-and-accuracy Top 10 rankings, and an Admin Control Center.

## Architecture

```text
├── docker-compose.yml               # MySQL 8.0 service
├── backend/                         # Express + TypeScript + mysql2 REST API
│   ├── database/schema.sql          # Relational MySQL DDL (8 tables)
│   └── src/
│       ├── db/mysql.ts              # Connection pool + auto-schema/seed
│       ├── repositories/            # Parameterized SQL queries
│       ├── controllers/             # Auth, Practice, Rankings, Admin
│       ├── middleware/              # JWT auth, RBAC, rate-limiting
│       └── routes/                  # /api/site-data & /api/v1/*
└── frontend/                        # Next.js 14 (App Router) + Tailwind CSS
```

## Quick Start

### 1. Start MySQL

Option A — Docker:
```bash
docker compose up -d
```

Option B — Local MySQL / XAMPP / Laragon:
1. Start MySQL on port `3306`.
2. Copy `backend/.env.example` to `backend/.env` and set `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE=nsctpreparation`.
3. Optionally import `backend/database/schema.sql` (the backend also creates tables and seeds initial data automatically on startup).

### 2. Backend API (`http://localhost:5000`)

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

### 3. Frontend Client (`http://localhost:3000`)

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

## Demo Accounts

- **Student:** `student@nsctpreparation.com` / `Student@123`
- **Admin:** `muhammadfaisal013612@gmail.com` / `Muhammad786@@`
