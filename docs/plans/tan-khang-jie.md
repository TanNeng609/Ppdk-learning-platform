# Tan Khang Jie: offline mode, PWA and deployment

**Use case:** UC4. **Quality attribute:** Reliability and offline resilience.
Read [README.md](README.md) first. **The `HttpClient` changes come first, because other pages need them.**

## Already there

- `vite-plugin-pwa` and `idb` are installed. The build already creates a service worker that caches the app files.
- `queueManager.ts` and `OfflineSync.ts` are empty. `ActivityPage.tsx` already calls `queueManager.enqueue` when saving fails.
- `docker compose up -d` runs both the database and the API.

## Task 1: HttpClient

Branch `feat/tkj-http-client`. File: `api-client/HttpClient.ts`.

1. Add `put` (for the plan editor) and `getBlob` (for the PDF download).
2. Throw an `HttpError` that includes the status code, so other code can tell "offline" from "refused".

## Task 2: Offline queue

Branch `feat/tkj-offline-queue`. Files: `offline-queue/queueManager.ts`, `api-client/OfflineSync.ts`, `main.tsx`.

1. Store attempts in IndexedDB with `idb`. Save the child's ID (from `ppdk_user`) with each one. **Tablets are shared, so only sync attempts that belong to the child who is logged in.** Otherwise one child's stars go to another.
2. Send the queue to `POST /attempts/sync` when the app starts, after login and when the connection returns. Wait longer after each failure.
3. Remove an attempt once its ID comes back in `results` (saved) or `rejected` (can never be saved, for example because the teacher removed that activity). Keep it if the server returns 401 or 5xx.
4. In `ActivityPage.tsx`, queue only when the network fails or the server returns 5xx. It now queues every error, including refused requests. Agree on this edit with Wei Neng.

You can build and test the queue before Luqmaan's API is ready. `POST /attempts/sync` returns 501 until then.

**Done when:** 3 activities finished offline appear on the server once each.

## Task 3: Work offline after a reload

Branch `feat/tkj-pwa`. Files: `vite.config.ts`, `public/manifest.json`, `components/`.

1. Save each child's activity list on the device, separately for each child, and use it when offline. Without this, the board shows an error after an offline reload.
2. Add app icons (192 and 512 px). `icons` in the manifest is empty.
3. Add an offline banner with an icon, and a friendly full-app error screen with a retry button.

To test the service worker, stop `dev:client`, then run `npm run build` and `npm run preview --workspace=packages/frontend-client -- --port 5173`. Keep port 5173, because the API only accepts requests from there. Offline mode does not work with `dev:client`.

## Task 4: End-to-end tests

Branch `feat/tkj-e2e`.

1. Install Playwright in the root: `npm install -D @playwright/test`, then `npx playwright install chromium`.
2. Test login, completing an activity, and offline: go offline, finish 3 activities, reload, go online, then check for exactly 3 new rows.

## Task 5: Evidence and deployment

- `reliability.md`: the Playwright result. Target: 0 lost and 0 duplicated attempts.
- Optional: deploy for a demo link. A real tablet needs an HTTPS address for offline mode, so without deployment use Chrome's tablet view. Vite reads `VITE_API_URL` from `packages/frontend-client/.env`, not the root `.env`. Use a new `JWT_SECRET`.

**Your video part:** turn Wi-Fi off during an activity, turn it back on and show the sync. Then show the Physical View against the running system.
