# Assignment 2 work plans: start here

Read this page, then your own plan:

| Member | Plan | Owns |
| :--- | :--- | :--- |
| Saw Cheng Rui | [saw-cheng-rui.md](saw-cheng-rui.md) | Login, roles, child UI kit, Social activity |
| Luqmaan Hyder Bhat | [luqmaan-hyder-bhat.md](luqmaan-hyder-bhat.md) | Attempts, rewards, live updates, Numeracy activity |
| Tan Wei Neng | [tan-wei-neng.md](tan-wei-neng.md) | Shared audio, child board, architecture docs |
| Tan Khang Jie | [tan-khang-jie.md](tan-khang-jie.md) | Offline mode, PWA, deployment, end-to-end tests |
| Numaan Hussain Suhaff | [numaan-hussain-suhaff.md](numaan-hussain-suhaff.md) | Teacher dashboard, PDF report, video |

## 1. Set up your computer

You need Node.js 20.12 or newer, Git and Docker Desktop (running). On Windows PowerShell, use `npm.cmd` if `npm` is blocked.

```bash
git clone https://github.com/TanNeng609/Ppdk-learning-platform.git ppdk-learning-platform
cd ppdk-learning-platform
npm install
cp .env.example .env
cp .env.example packages/database/.env
docker compose up -d postgres
npm run db:generate
npm run build --workspace=packages/database
npm run db:migrate --workspace=packages/database
npm run db:seed
```

Then use two terminals: `npm run dev:api` and `npm run dev:client`. Open http://localhost:5173.

Already cloned? Run `git pull`, then `npm install`, then the three lines from `db:generate` to `db:migrate`.

To run the database tests as well (they are skipped otherwise), create the test database once:

```bash
docker exec ppdk-postgres createdb -U ppdk ppdk_test_db
```

Then apply the tables to it. In PowerShell:

```powershell
$env:DATABASE_URL="postgresql://ppdk:ppdk_dev_password@localhost:5432/ppdk_test_db"; npx.cmd prisma migrate deploy --schema packages/database/prisma/schema.prisma; Remove-Item Env:DATABASE_URL
```

## 2. Work before login is ready

You do not need to wait for login. Run this in the repo root to make a test token:

```bash
node -e "console.log(require('jsonwebtoken').sign({sub:'child-1',role:'CHILD',fullName:'Adam'},'dev-jwt-secret-change-in-prod',{expiresIn:'8h'}))"
```

For a teacher, use `sub:'teacher-1',role:'TEACHER',fullName:'Cikgu Aisyah'`. In the browser, open DevTools, go to Application > Local Storage, and save the token as `ppdk_token`.

## 3. What we all agree on

Tell the group before changing anything in this section, because other people build against it.

**Browser storage (set at login):** `ppdk_token` is the token. `ppdk_user` is JSON: `{ id, fullName, role }`.

**API** (all under `/api`; types are in `packages/database/src/types.ts`):

| Route | Send | Get back |
| :--- | :--- | :--- |
| `POST /auth/teacher/login` | `{ email, password }` | `{ token, user }` |
| `GET /auth/avatars?classroom=` | | `{ children: ChildAvatarDTO[] }` |
| `POST /auth/child/login` | `{ avatarId, pin }`, where `avatarId` is the child's `userId` and `pin` looks like `"1-2-3"` | `{ token, user, sensoryPref }` |
| `GET /auth/me` | | `{ user, sensoryPref? }` |
| `POST /attempts` | `AttemptSubmissionDTO` | `RewardResultDTO` |
| `POST /attempts/sync` | `{ attempts: AttemptSubmissionDTO[] }` | `{ results: RewardResultDTO[], rejected: [{ attemptId, reason }] }` |
| `GET /children/me/rewards` | | `{ totalStars, badges }` |
| `GET /teacher/children` | | `{ children }` |
| `GET /teacher/activities` (new) | | `{ activities }` |
| `PUT /teacher/children/:id/plan` | `{ assignments: [{ activityId, difficultyLevel }], sensoryPref }` | the saved plan |

**Live update:** Socket.IO event `progress:update`, sending `ProgressUpdateEvent` to the room `teacher:<teacherId>`. The client connects with `auth: { token }`.

**Backend code:** the controller handles HTTP, the service holds the logic, and only the repository uses Prisma. Copy the style of `modules/activity/`. Wrap every new route in `asyncHandler(...)` in `api.route.ts`, and check request bodies with `validateBody`.

## 4. Order of work

| Step | Who | Why |
| :--- | :--- | :--- |
| 1 | Cheng Rui: login. Khang Jie: `HttpClient` changes. Wei Neng: shared audio helper. Luqmaan: `POST /attempts`. | Others need these, so merge them first |
| 2 | Khang Jie: offline queue. Numaan: dashboard. Luqmaan: live updates and Numeracy. Cheng Rui: UI kit and Social. | Main features |
| 3 | Everyone: test together, then write the evidence file | Quality attributes are worth 40% |
| 4 | Everyone: record the video. Numaan edits. | Presentation is worth 20% |

Numaan can start the class list and plan editor in step 1, using a teacher test token.

## 5. Git rules

1. Start from the latest main: `git switch main`, `git pull`, then `git switch -c feat/<initials>-<short-name>`.
2. Before pushing, run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`.
3. Push, open a pull request and get one approval. Never push to `main`.
4. If `package-lock.json` conflicts, run `git checkout origin/main -- package-lock.json`, then `npm install`, then commit it.
5. Tell the group before editing a shared file: `api.route.ts`, `schema.prisma`, `types.ts`, `App.tsx` or either activity registry.

## 6. Evidence file

Each quality attribute needs one page in `docs/quality-evidence/`. Follow the headings in [modifiability.md](../quality-evidence/modifiability.md): the attribute, the decision from Assignment 1, how the code does it, how you tested it, the measured result, and a screenshot. Only write numbers you measured.
