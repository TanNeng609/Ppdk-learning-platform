# Luqmaan Hyder Bhat: progress, rewards and performance

**Use cases:** UC3, and the server side of UC4. **Quality attribute:** Performance.
Read [README.md](README.md) first. **`POST /attempts` comes first, because offline sync and the dashboard need it.**

## Already there

- `progressController.ts` has empty routes. `calculateRewardStars` works. `notification.ts` only writes a log line.
- `ActivityPage.tsx` already sends each finished activity to `POST /attempts` and shows `RewardModal`.
- The attempt and badge tables exist, with 3 badges in the demo data (1, 5 and 10 stars).

## Task 1: Save attempts and give rewards

Branch `feat/lhb-attempts-api`. Files: `packages/backend-api/src/modules/progress/`.

1. Add `progressRepository.ts` and `progressService.ts`.
2. `POST /attempts`: check the body (score 0 to 100, duration above 0). Take the child's ID from the token, never from the body. Return 403 if the activity is not assigned to the child.
3. Work out the stars on the server, save the attempt, then unlock any badge the child's total has reached. Do this in one database transaction.
4. If the attempt ID already exists for this child, return the same reward and save nothing. If it belongs to another child, return 409.
5. `POST /attempts/sync`: run the same logic for each item in the list.
6. `GET /children/me/rewards`: return total stars and badges.

**Done when:** tests show that sending the same attempt twice saves one row, and that a badge unlocks at its milestone.

## Task 2: Live updates

Branch `feat/lhb-live-updates`. Files: `shared/services/notification.ts`, `index.ts`.

1. Install: `npm install socket.io --workspace=packages/backend-api`.
2. Attach Socket.IO to the HTTP server with the same CORS origin as the API. Check the token on connection and accept teachers only.
3. Put each teacher in the room `teacher:<teacherId>`.
4. Send `progress:update` after the attempt is saved, without making the child wait for it. Do not send it for a repeated attempt.

**Done when:** a connected teacher receives the event, and a child token is refused.

## Task 3: Reward screen

Branch `feat/lhb-reward-modal`. File: `components/RewardModal.tsx`.

1. Add the star animation, praise sound and badge picture. Show them at once, before the server replies.
2. Follow the child's settings: no sound if sound is off, no animation if motion is reduced.
3. Add `first-star.svg`, `bright-learner.svg` and `super-achiever.svg` in `public/assets/reward-badges/`.
4. `ActivityPage.tsx` must pass new badges to the modal. Agree on that edit with Wei Neng.

## Task 4: Numeracy activity

Branch `feat/lhb-numeracy-activity`, in its own pull request.

1. Follow `child-arena/activities/HOW_TO_ADD_ACTIVITY.md` with type `NUMERACY`. The content shape is in the seed file (`act-num-1`, `act-num-2`).
2. Show the objects, then large number buttons. Use Wei Neng's audio helper.
3. Add `stars-3.svg` and `apples-5.svg` in `public/assets/flashcards-svg/`.

## Task 5: Evidence

`performance.md`, with two measurements:

- Time from tap to feedback over 50 taps with 4x CPU slowdown in Chrome. Target: 95% under 100 ms.
- `POST /attempts` response time using `npx autocannon`. Target: 95% under 200 ms. Use a new attempt ID for each request, or you only measure repeats.

**Your video part:** a child completing an activity, matched to the sequence diagram, plus the timing results.
