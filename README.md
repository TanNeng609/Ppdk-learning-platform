# PPDK Digital Learning Platform (Group 6)

Working PWA prototype of the PPDK Digital Learning Platform implementing the 4+1 Architectural Views and 7 Use Cases (UC1–UC7).

## Repository Structure (Development View)

- `packages/frontend-client` — React 18 + Vite + TypeScript PWA (`child-arena`, `teacher-arena`, `pages/visual-login`, `components`, `api-client`, `offline-queue`)
- `packages/backend-api` — Node.js 20 + Express + TypeScript API (`modules/auth`, `modules/activity`, `modules/progress`, `modules/reporting`, `shared`, `routes`)
- `packages/database` — PostgreSQL + Prisma ORM (`prisma/schema.prisma`, `seeds/ppdk_curriculum_seed.ts`, shared `src/types.ts`)
- `docs/architecture` — 4+1 View diagrams ([Architecture Index](docs/architecture/README.md) | [Assignment 1 Views](docs/architecture/assignment-1-views.md))
- `docs/quality-evidence` — Quality attribute evidence files

## Setup & Run Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment:**
   Copy `.env.example` to `.env` and `packages/database/.env` (both are gitignored; update `DATABASE_URL` and `JWT_SECRET` for your environment).
3. **Start PostgreSQL 16 (via Docker):**
   ```bash
   docker compose up -d postgres
   docker compose ps   # verify ppdk-postgres is healthy
   ```
4. **Generate Prisma client, build `@ppdk/database`, apply migrations, and seed demo data:**
   *(On Windows PowerShell, use `npm.cmd` if `.ps1` script execution is restricted. `@ppdk/database` must be built before running `typecheck`, `test`, or `dev` on a fresh clone.)*
   ```bash
   npm run db:generate
   npm run build --workspace=packages/database
   npm run db:migrate --workspace=packages/database -- --name init
   npm run db:seed
   ```
5. **Run backend and frontend:**
   ```bash
   npm run dev:api
   npm run dev:client
   ```

## Test & Verify

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Demo Accounts (from `ppdk_curriculum_seed.ts`)

- **Teacher:** `aisyah@ppdk.edu.my` / `Teacher123!` (Classroom: `Bilik Anggerik`)
- **Children:** `Adam`, `Siti`, `Wei Ming`, `Priya`, `Haziq` (Picture PIN: `1-2-3`)

## Work Plans

Each member's tasks, the shared API contract and the order of work: [docs/plans](docs/plans/README.md).

## Adding a New Activity Plugin

See [HOW_TO_ADD_ACTIVITY.md](packages/frontend-client/src/child-arena/activities/HOW_TO_ADD_ACTIVITY.md).
