# Quality Attribute Evidence: Reliability and Offline Resilience

## 1. Quality Attribute

**Reliability and offline resilience (UC4):** A child can continue an already-loaded activity when the network is unavailable. The app stores the completed attempt on the device and sends it to the server after the connection returns, rather than losing the child's progress.

## 2. Architecture Decision (from Assignment 1)

The [Physical View (Figure 4)](../architecture/figure-4-physical-view.png) places the PWA and local cache on the child's device, with the application server and PostgreSQL database on the server side. The [Process View (Figure 2)](../architecture/figure-2-process-view.png) describes the flow from a completed attempt to progress persistence and rewards. For the prototype, the browser's IndexedDB holds pending attempts and cached activity lists; the Vite PWA service worker caches the app shell and packaged assets.

## 3. Relevant Software Components

- **Activity submission:** `packages/frontend-client/src/child-arena/ActivityPage.tsx`
- **Child-specific offline queue:** `packages/frontend-client/src/offline-queue/queueManager.ts`
- **Synchronization and retry:** `packages/frontend-client/src/api-client/OfflineSync.ts`
- **Cached activity lists and board:** `packages/frontend-client/src/offline-queue/activityCache.ts` and `packages/frontend-client/src/child-arena/ChildBoardPage.tsx`
- **PWA configuration:** `packages/frontend-client/vite.config.ts`
- **Server-side sync and persistence:** `packages/backend-api/src/modules/progress/progressService.ts` and `progressRepository.ts`
- **End-to-end test:** `e2e/offline.spec.ts`; setup instructions: `e2e/README.md`

## 4. Implementation Mechanism

The frontend first sends an attempt to `POST /api/attempts`. When a network error or server error occurs, it saves the attempt, its client-generated ID and the child's ID to IndexedDB. Requests rejected with a client error are not queued. The queue is scoped to the signed-in child, and the sync code checks the session before sending a batch to `POST /api/attempts/sync`.

Synchronization is attempted on startup, after a session change and when the connection returns. Temporary failures are retried with an increasing delay. Attempts reported as saved or permanently rejected are removed; attempts remain queued on authentication or server failures. The backend checks attempt IDs so that resending an already-saved attempt for the same child returns the existing result rather than creating another row.

The app also saves each child's activity list separately. After a network failure, the child's last saved list can be used to reopen activities. This is a cached copy and may not include changes made by a teacher while the device was offline.

## 5. Evaluation Methodology

Run `npm run test:e2e` following `e2e/README.md`. The tests use Chromium, the production frontend preview, the real backend API and an isolated local PostgreSQL test database. The test creates its own teacher, child and three assigned literacy activities.

1. Sign in using the child's picture PIN and confirm the learning board loads.
2. Complete an activity online and check that the server records an attempt.
3. Disconnect the browser, complete three different activities and verify that no new server rows appear while offline.
4. Reload the app while still offline and confirm the saved board appears.
5. Reconnect and check for three additional rows, one for each activity, with three distinct attempt IDs. Confirm the child's offline queue is empty.

## 6. Actual Measured Results

For the Playwright run on the integrated application at commit `50b5222`:

| Measurement | Result |
| --- | --- |
| End-to-end tests | 3 passed out of 3 |
| Offline activity attempts completed | 3 |
| New server rows while offline | 0 |
| New server rows after reconnection | 3, for three different activities |
| Distinct saved offline attempt IDs | 3 |
| Child's queue after synchronization | 0 entries |

For this run, the observed result was **0 missing and 0 duplicate attempts** among the three tested. This is a result for the tested scenario, not a guarantee for every failure condition.

## 7. Evidence and Screenshots

- Automated test and assertions: `e2e/offline.spec.ts`.
- Reproduction instructions: `e2e/README.md`.
- Playwright HTML report from the run:

  ![Playwright report showing three passing end-to-end tests](screenshots/reliability-e2e-results.jpg)

## 8. Conclusion and Limitations

The measured run demonstrates that three offline attempts survived a reload and were saved once each after reconnection in the test environment. The result does not establish reliability across all devices, interrupted writes, browser-storage eviction, prolonged outages or every account-switching scenario.

An activity list must have been loaded and cached while online before it can be reused offline. The app shell and packaged media must also have been cached. Browser storage can be cleared or unavailable, and offline use on a physical tablet requires an appropriate secure context, normally HTTPS. Rerun the tests after final integration and record the outcome and screenshot before submission.
