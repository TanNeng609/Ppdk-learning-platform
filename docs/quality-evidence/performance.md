# Quality Attribute Evidence: Performance

## 1. Quality Attribute

**Performance (response time):** A child who taps an answer sees feedback straight away, even on a slow tablet, and finished activities are saved quickly when a whole class is using the app. Slow feedback can make a child with special needs tap again or lose attention.

| Measurement | Target |
| --- | --- |
| Tap to feedback on a slowed-down device | 95% under 100 ms |
| `POST /api/attempts` response time | 95% under 200 ms |

## 2. Architecture Decision (from Assignment 1)

The [Process View (Figure 2)](../architecture/figure-2-process-view.png) describes the flow from a finished activity to saved progress and rewards. The [Physical View (Figure 4)](../architecture/figure-4-physical-view.png) places the app and its cache on the child's device, with the server and database elsewhere. The prototype follows this split: the device answers the child by itself, and the server is only needed to save the result.

## 3. Relevant Software Components

- **Activities:** `packages/frontend-client/src/child-arena/activities/`
- **Submitting an attempt:** `packages/frontend-client/src/child-arena/ActivityPage.tsx`
- **Reward screen:** `packages/frontend-client/src/components/RewardModal.tsx`
- **Saving an attempt:** `packages/backend-api/src/modules/progress/progressService.ts` and `progressRepository.ts`
- **Live updates:** `packages/backend-api/src/shared/services/notification.ts`
- **Measurement script:** `e2e/performance.ts`

## 4. Implementation Mechanism

- **Answers are checked on the device.** The feedback for a tap never waits for the network.
- **Stars are shown before the server replies.** The attempt is sent in the background, and a new badge is added to the reward screen when the reply arrives.
- **Pictures and code are cached on the device** by the PWA service worker.
- **Each attempt is saved in one short database transaction.** Only that child's row is locked, so children do not wait for each other.
- **The teacher's live update is sent after the save and is not awaited,** so it does not delay the child's response.

## 5. Evaluation Methodology

Run `npm run test:performance` (see `e2e/README.md`). The script creates a temporary PostgreSQL database with the demo data, builds the production website, starts the real API, runs both tests one after the other, and removes everything afterwards.

1. **Tap to feedback:** Chrome runs with a 4x CPU slowdown and a 1024x768 touch screen. The script makes 50 taps across five activities of all three types, half on the right answer and half on a wrong one. Time is measured from the moment the finger lifts to the first painted frame that shows the feedback words. No taps are left out as a warm-up.
2. **Saving an attempt:** `autocannon` sends 2000 attempts over 10 connections, for 10 different children. Each connection sends its next attempt as soon as the last one is answered. Every request has a new attempt ID, because a repeated ID only returns the earlier result. The script then checks that the database holds exactly 2000 new rows.

**Test environment (30 December 2026):** commit `696d358`, Intel Core i7-12700H with 16 GB of memory, Windows 11, Node.js 24, Chrome 159, PostgreSQL 16 in Docker. Everything ran on this one computer, with other programs open.

## 6. Actual Measured Results

The whole script was run three times. Both targets were met every time.

### Tap to feedback, 4x CPU slowdown (50 taps per run)

| Run | Median | 95% within | Slowest | Target for 95% | Result |
| --- | --- | --- | --- | --- | --- |
| 1 | 29.8 ms | **72.3 ms** | 163.3 ms | 100 ms | Pass |
| 2 | 19.9 ms | **48.9 ms** | 134.0 ms | 100 ms | Pass |
| 3 | 27.4 ms | **45.2 ms** | 162.3 ms | 100 ms | Pass |

### `POST /api/attempts`, 10 connections (2000 requests per run)

| Run | Median | 95% within | Slowest | Target for 95% | Result | Successful | New rows |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 48.9 ms | **61.7 ms** | 106.4 ms | 200 ms | Pass | 2000 | 2000 |
| 2 | 53.8 ms | **71.0 ms** | 97.5 ms | 200 ms | Pass | 2000 | 2000 |
| 3 | 45.7 ms | **56.8 ms** | 102.4 ms | 200 ms | Pass | 2000 | 2000 |

The server saved about 180 to 200 attempts a second.

## 7. Evidence

- Measurement script: `e2e/performance.ts`.
- Output of run 1:

```text
Tap to feedback, 4x CPU slowdown
┌─────────────────────┬────────┐
│ (index)             │ Values │
├─────────────────────┼────────┤
│ Samples             │ 50     │
│ Median (ms)         │ 29.8   │
│ 95% within (ms)     │ 72.3   │
│ Slowest (ms)        │ 163.3  │
│ Target for 95% (ms) │ 100    │
│ Result              │ 'PASS' │
└─────────────────────┴────────┘

POST /api/attempts, 10 connections
┌─────────────────────┬────────┐
│ (index)             │ Values │
├─────────────────────┼────────┤
│ Samples             │ 2000   │
│ Median (ms)         │ 48.9   │
│ 95% within (ms)     │ 61.7   │
│ Slowest (ms)        │ 106.4  │
│ Target for 95% (ms) │ 200    │
│ Result              │ 'PASS' │
└─────────────────────┴────────┘
Successful: 2000 of 2000. New rows saved: 2000. About 181 attempts a second.
```

## 8. Conclusion and Limitations

In all three runs, 95% of taps showed feedback within 73 ms and 95% of attempts were saved within 71 ms, so both targets were met.

- **A few taps were slower than 100 ms.** The slowest in each run took between 134 and 163 ms. The target allows for 5% of taps.
- **A slowed-down laptop is not a real tablet.** The CPU slowdown only imitates a weaker device.
- **The results depend on how busy the computer is.** On 31 December 2026, with about 1.3 GB of memory free, two more runs on the same laptop met the saving target (116 and 111 ms) but missed the tap target (115 and 117 ms). The code version measured above was equally slow at that time (173 ms), so later code changes were not the cause.
- **The response times leave out network delay,** because the browser, server and database were on the same computer. Real times will be longer by the delay of the network used. This does not affect tap feedback, which needs no network.
- **Only short histories were tested.** Each child had at most 200 attempts. Years of data were not measured, and an index on the child's attempts would be the first improvement to consider.
