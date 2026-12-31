# PPDK Digital Learning Platform

A learning web app for children with special needs at a PPDK (community-based rehabilitation centre), and for their teachers. Children log in with pictures instead of a password, play short learning activities and earn stars. Teachers choose each child's activities and follow their progress.

**CSE341 Assignment 2, Group 6:** Luqmaan Hyder Bhat, Numaan Hussain Suhaff, Saw Cheng Rui, Tan Khang Jie, Tan Wei Neng

![The child's learning board, with stars, badges and activities](docs/screenshots/child-board.png)

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Run the app](#run-the-app)
- [Try the app](#try-the-app)
- [Run the tests](#run-the-tests): [all](#1-unit-and-integration-tests), [security](#2-security-tests), [performance](#3-performance-tests), [reliability](#4-reliability-tests-offline-mode), [usability](#5-usability-check)
- [Troubleshooting](#troubleshooting)
- [Architecture](#architecture)

## Screenshots

The progress shown is sample data. A new installation starts with no stars.

### For children

| Choose your picture | Tap the picture PIN |
| :---: | :---: |
| ![Login page with five children to choose from](docs/screenshots/login.png) | ![Picture PIN page with star, apple, sun and heart](docs/screenshots/picture-pin.png) |
| **Words activity** | **Counting activity** |
| ![Choosing the cat from three pictures](docs/screenshots/activity-literacy.png) | ![Counting three stars](docs/screenshots/activity-numeracy.png) |
| **Feelings activity** | **Reward** |
| ![Choosing the happy face](docs/screenshots/activity-social.png) | ![Great Job message with three stars](docs/screenshots/reward.png) |

### For teachers

| My class | Class progress |
| :---: | :---: |
| ![Teacher's class page](docs/screenshots/teacher-dashboard.png) | ![Chart of stars earned by each child](docs/screenshots/class-progress.png) |
| **One child's progress** | **Learning plan** |
| ![Progress page for Adam](docs/screenshots/child-progress.png) | ![Choosing activities and levels for Adam](docs/screenshots/plan-editor.png) |

## Features

- **Picture login** for children, locked for 5 minutes after 5 wrong tries
- **Three kinds of activity:** words, counting, and feelings and habits
- **Stars and badges** after each activity
- **Sound and Calm Mode** settings for children who are sensitive to noise or movement
- **Offline play:** finished activities are kept on the device and saved when the connection returns
- **Learning plans** that the teacher sets for each child
- **Live progress charts** and a **PDF report** for each child

## Run the app

### You need

- [Node.js](https://nodejs.org) 20.12 or newer
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), open and running
- [Git](https://git-scm.com)
- [Google Chrome](https://www.google.com/chrome/), for the performance tests

The commands are for **Windows PowerShell**. On macOS or Linux, type `npm` and `npx` instead of `npm.cmd` and `npx.cmd`.

### First-time setup

**1. Get the code.** The repository is private, so sign in to a GitHub account that has access when asked.

```powershell
git clone https://github.com/TanNeng609/ppdk-learning-platform.git
cd ppdk-learning-platform
```

**2. Install the packages and create the settings files.** The example settings work without changes.

```powershell
npm.cmd install
cp .env.example .env
cp .env.example packages/database/.env
```

**3. Start the database.** The second command should show `ppdk-postgres` as `healthy`. This can take a few seconds.

```powershell
docker compose up -d postgres
docker compose ps
```

**4. Create the tables and add the demo accounts.** Run these in order.

```powershell
npm.cmd run db:generate
npm.cmd run build --workspace=packages/database
npx.cmd prisma migrate deploy --schema packages/database/prisma/schema.prisma
npm.cmd run db:seed
```

The last line should say `Seed completed: 1 teacher, 5 children, 6 activities, 3 badge milestones.`

### Start the app

Open two terminals in the project folder and leave both running.

Terminal 1, the server:

```powershell
npm.cmd run dev:api
```

Terminal 2, the website:

```powershell
npm.cmd run dev:client
```

Then open **http://localhost:5173**.

Next time, open Docker Desktop, run `docker compose up -d postgres`, and start the two terminals again.

### Stop the app

Press `Ctrl+C` in both terminals, then run `docker compose stop`. The data is kept.

## Try the app

| Role | Login |
| :--- | :--- |
| **Child** | Choose Adam, Siti, Wei Ming, Priya or Haziq, then tap **Star, Apple, Sun** |
| **Teacher** | Select **Teacher Login**: `aisyah@ppdk.edu.my` / `Teacher123!` |

1. Log in as **Adam**, play **Count the Stars (3)** and collect the stars.
2. In a private browser window, log in as the **teacher** and open Adam's **Progress**.
3. Play another activity as Adam. The teacher's page updates by itself.
4. On Adam's progress page, select **Download report (PDF)**.
5. Select **Edit plan**, remove an activity and save. It is gone when Adam's board is opened again.

## Run the tests

Finish the [first-time setup](#first-time-setup) and keep the database running. Run every command from the project folder.

| Quality attribute | Command | Recorded results |
| :--- | :--- | :--- |
| Security | `npm.cmd test --workspace=packages/backend-api -- src/routes --reporter=verbose` | [security.md](docs/quality-evidence/security.md) |
| Performance | `npm.cmd run test:performance` | [performance.md](docs/quality-evidence/performance.md) |
| Reliability | `npm.cmd run test:e2e`, after the setup in [section 4](#4-reliability-tests-offline-mode) | [reliability.md](docs/quality-evidence/reliability.md) |
| Modifiability | None. It is measured from the Git history | [modifiability.md](docs/quality-evidence/modifiability.md) |
| Usability | Lighthouse in Chrome, see [section 5](#5-usability-check) | |

### Create the test database (once)

Some tests need a separate database, so they never touch the app's data. **Without it, those tests are skipped.**

```powershell
docker exec ppdk-postgres createdb -U ppdk ppdk_test_db
$env:DATABASE_URL="postgresql://ppdk:ppdk_dev_password@localhost:5432/ppdk_test_db"
npx.cmd prisma migrate deploy --schema packages/database/prisma/schema.prisma
Remove-Item Env:DATABASE_URL
```

### 1. Unit and integration tests

```powershell
npm.cmd test
```

Expected: **156** server tests and **109** website tests pass.

The code checks that also run on GitHub for every pull request:

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
```

### 2. Security tests

```powershell
npm.cmd test --workspace=packages/backend-api -- src/routes --reporter=verbose
```

Expected: **75 tests pass**, in about 10 seconds. If some are skipped, create the test database above.

| What is tested | Expected answer |
| :--- | :--- |
| Every protected route with a missing, forged, unsigned or expired login | 401 |
| A child using teacher routes, and a teacher using child routes | 403 |
| A teacher opening a child from another class | 404 |
| Passwords or PIN hashes in any reply | None |
| Five wrong PINs, then the right PIN | 423 (locked) |
| 40 wrong PINs sent at the same moment | Only 5 are checked, then locked |

To check by hand while the app is running:

- **No login:** `curl.exe -i http://localhost:4000/api/teacher/children` answers `401 Unauthorized`.
- **Wrong role:** log in as a child, then open http://localhost:5173/teacher. The app does not show the teacher's page.
- **PIN lock:** choose a child and enter a wrong PIN five times. That child is locked for 5 minutes, and the other children can still log in.

### 3. Performance tests

Close other programs first, because they affect the times. Then run:

```powershell
npm.cmd run test:performance
```

It takes 1 to 2 minutes. It makes its own database and website and removes them afterwards, so the app can stay as it is.

| What is measured | Target |
| :--- | :--- |
| Time from a child's tap to the feedback on screen, with Chrome slowed down 4 times (50 taps) | 95% under 100 ms |
| Time to save a finished activity, with 10 connections at once (2000 requests) | 95% under 200 ms |

Each table in the output ends with `PASS` or `FAIL`. Both targets were met in the three recorded runs. **The result depends on the computer:** on the same laptop with many programs open and little free memory, saving still passed but tap feedback took 115 to 117 ms and missed its target.

### 4. Reliability tests (offline mode)

These play the app in a real browser, disconnect it, finish three activities offline, reconnect, and check that each one is saved exactly once.

Stop the app first (`Ctrl+C` in both terminals), because the tests use the same ports. Set up once:

```powershell
npx.cmd playwright install chromium
docker exec ppdk-postgres createdb -U ppdk ppdk_e2e_test
$env:DATABASE_URL="postgresql://ppdk:ppdk_dev_password@localhost:5432/ppdk_e2e_test"
npx.cmd prisma migrate deploy --schema packages/database/prisma/schema.prisma
Remove-Item Env:DATABASE_URL
```

Then run:

```powershell
npm.cmd run build
$env:E2E_DATABASE_URL="postgresql://ppdk:ppdk_dev_password@localhost:5432/ppdk_e2e_test"
npm.cmd run test:e2e
```

Expected: **3 passed**.

### 5. Usability check

With the app running, open http://localhost:5173 in Chrome. Press `F12`, open the **Lighthouse** tab, tick only **Accessibility** and select **Analyze page load**. The target is a score of 90 or more.

## Troubleshooting

| Problem | What to do |
| :--- | :--- |
| `npm.ps1 cannot be loaded because running scripts is disabled` | Type `npm.cmd` and `npx.cmd`, as shown above |
| `Can't reach database server` | Open Docker Desktop, run `docker compose up -d postgres` and wait for `healthy` |
| Port `5432` is already in use | Another PostgreSQL is running on this computer. Stop it, then try again |
| Port `4000` or `5173` is already in use | Close the other terminal that is running the app |
| Cannot find module `@ppdk/database` | Run `npm.cmd run build --workspace=packages/database` |
| The login page shows no children | Check that Terminal 1 is running, then run `npm.cmd run db:seed` |
| `Executable doesn't exist` in the reliability tests | Run `npx.cmd playwright install chromium` |

## Architecture

| Folder | Contents | Technology |
| :--- | :--- | :--- |
| `packages/frontend-client` | Website for children and teachers, with offline support | React 18, Vite, TypeScript |
| `packages/backend-api` | Login, activities, progress, live updates and reports | Node.js, Express, Socket.IO, TypeScript |
| `packages/database` | Tables, demo data and shared types | PostgreSQL 16, Prisma |
| `e2e` | Reliability and performance tests | Playwright, autocannon |
| `docs` | Architecture, quality evidence and work plans | |

- [Architecture views from Assignment 1](docs/architecture/README.md) (4+1 views and use cases)
- [Quality attribute evidence](docs/quality-evidence)
- [How to add a new activity](packages/frontend-client/src/child-arena/activities/HOW_TO_ADD_ACTIVITY.md)
- [Team setup and Git workflow](TEAM_SETUP.md)
- [Work plans](docs/plans/README.md)
