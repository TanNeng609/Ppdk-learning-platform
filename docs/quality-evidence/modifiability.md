# Quality Attribute Evidence: Modifiability and Extensibility

- **Owner:** Tan Wei Neng (TWN)
- **Target:** `0` lines changed in `progress/`, `reporting/`, or `auth/` when adding a new activity type.

## 1. Architecture Decision (from Assignment 1)
- Abstract `LearningActivity` with `Is-a` subclasses.
- `activity/` module separated from `progress/` and `reporting/`.

## 2. Mechanism in Code
- **Frontend Plugin Contract & Registry:** Each activity lives in its own folder under `packages/frontend-client/src/child-arena/activities/<type>/` and exports an `ActivityPlugin<C, A>` (`{ type, Component, evaluate, media }`).
- **Backend Plugin Registry:** `packages/backend-api/src/modules/activity/activityRegistry.ts` registers activity evaluators/validators by `type`.
- `ChildBoardPage` and `ActivityCanvas` look up plugins dynamically from the registry—no hardcoded `switch` statements in reward, progress, auth, or dashboard code.

## 3. Evidence
- *To be populated when the 3rd activity (Social and Living Skills) PR and 4th live activity demo are completed:*
  - `git diff --stat` output for the 3rd activity PR.
  - Guide: [HOW_TO_ADD_ACTIVITY.md](../../packages/frontend-client/src/child-arena/activities/HOW_TO_ADD_ACTIVITY.md).
