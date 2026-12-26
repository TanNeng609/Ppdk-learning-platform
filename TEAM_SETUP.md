# PPDK Digital Learning Platform — Team Setup & Git Workflow Guide

This guide helps all Group 6 members clone, run, and contribute to `ppdk-learning-platform` in parallel.

---

## 1. Clone the Repository

```bash
git clone https://github.com/TanNeng609/Ppdk-learning-platform.git ppdk-learning-platform
cd ppdk-learning-platform
```

---

## 2. Install Dependencies

Requires **Node.js 20.12+** and **npm** (on Windows PowerShell, use `npm.cmd` and `npx.cmd` if `.ps1` execution is disabled):

```bash
npm install
```

---

## 3. Environment Configuration

Copy `.env.example` to both the root and `packages/database/`:

```bash
cp .env.example .env
cp .env.example packages/database/.env
```

> **Note:** Both `.env` files are gitignored. Never commit `.env` files, passwords, or JWT secrets.

---

## 4. Docker & PostgreSQL 16 Setup

Ensure **Docker Desktop** is running, then start PostgreSQL 16:

```bash
docker compose up -d postgres
docker compose ps   # wait until ppdk-postgres shows (healthy)
```

---

## 5. Prisma Client, Build Database Package, Migration & Seeding

> **Important:** `@ppdk/database` exports compiled types from `dist/`. On a fresh clone, always run `npm run db:generate` and `npm run build --workspace=packages/database` before running `typecheck`, `test`, or `dev`.

```bash
npm run db:generate
npm run build --workspace=packages/database
npm run db:migrate --workspace=packages/database
npm run db:seed
```

Demo accounts seeded by `ppdk_curriculum_seed.ts`:
- **Teacher:** `aisyah@ppdk.edu.my` / `Teacher123!` (Classroom: `Bilik Anggerik`)
- **Children:** `Adam`, `Siti`, `Wei Ming`, `Priya`, `Haziq` (Picture PIN: `1-2-3`)

---

## 6. Start Frontend & Backend Locally

Run in two separate terminals:

```bash
# Terminal 1 — Backend API (http://localhost:4000/api/health)
npm run dev:api

# Terminal 2 — Frontend PWA (http://localhost:5173)
npm run dev:client
```

Verify code quality before opening a PR:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

---

## 7. Feature Branch Naming & Pull Request Workflow

`main` is protected—**never push directly to `main`**.

1. **Sync `main` and create a feature branch:**
   ```bash
   git checkout main
   git pull origin main
   git checkout -b feat/<initials>-<short-name>
   # Examples: feat/scr-visual-login, feat/lhb-reward-modal, feat/tkj-offline-queue, feat/nhs-teacher-dashboard
   ```
2. **Keep PRs small** (under ~400 lines) with the use case or quality attribute in the title (e.g., `UC1: implement visual PIN login`).
3. **Ensure CI passes** (`lint`, `typecheck`, `test`) and request **1 approval** from another group member before merging.
4. **Shared files** (`api.route.ts`, `schema.prisma`, `types.ts`, `activities/registry.ts`): coordinate changes and resolve merge conflicts with the file's owner.

---

## 8. Team Responsibilities (Assignment 2)

| Member | Initials | Module / Layer Owned | Quality Attribute & Evidence |
| :--- | :--- | :--- | :--- |
| **Saw Cheng Rui** | `SCR` | Module 1 (`auth/`), `requireAuth`/`requireRole`, `api.route.ts`, `pages/visual-login/`, child UI kit (`components/`), Social & Living Skills plugin (added last via registry) | **Security (RBAC)** & **Usability / Accessibility** (`security.md`, `usability.md`) |
| **Luqmaan Hyder Bhat** | `LHB` | Module 3 (`progress/`), `shared/services/notification`, `rewardsRules`, `RewardModal`, Numeracy & Cognitive plugin | **Performance** (`performance.md`) |
| **Tan Wei Neng** | `TWN` | Monorepo, CI, `packages/database` (`schema.prisma`, `migrations/`, `seeds/`), Module 2 (`activity/`), plugin registry, `ActivityCanvas`, `child-arena/`, Literacy plugin | **Modifiability & Extensibility** (`modifiability.md`) |
| **Tan Khang Jei** | `TKJ` | PWA (`vite-plugin-pwa`, `manifest.json`), `offline-queue/`, `api-client/`, `docker-compose.yml`, error boundary, Playwright E2E tests | **Reliability & Offline Resilience** (`reliability.md`) |
| **Numaan Hussain Suhaff** | `NHS` | Module 4 (`reporting/`), `teacher-arena/` (dashboard, plan editor, `ProgressChart`, PDFKit report), video editing & final submission | Supports **Performance** & **Security** |
