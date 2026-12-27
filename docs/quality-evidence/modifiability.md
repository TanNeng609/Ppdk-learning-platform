# Quality Attribute Evidence: Modifiability and Extensibility

## 1. Quality Attribute
**Modifiability and Extensibility** — Adding a new interactive learning activity type to the PPDK Digital Learning Platform without modifying unrelated modules (`auth/`, `progress/`, `reporting/`, reward calculation, `ActivityCanvas`, or `ChildBoardPage`).

## 2. Architecture Decision (from Assignment 1)
- **Logical View (Figure 1):** `LearningActivity` is modeled as an abstract parent class generalized via `Is-a` inheritance (`LiteracyAndCommActivity`, `NumeracyAndCognitiveActivity`, `SocialAndLivingSkillActivity`), keeping `Module 2: Learning Activity` decoupled from `Module 1: Auth`, `Module 3: Progress & Reward`, and `Module 4: Teacher Dashboard & Reporting`.
- **Development View (Figure 3):** Domain-based backend modules (`auth/`, `activity/`, `progress/`, `reporting/`) and a modular `child-arena/activities/` frontend directory ensure high cohesion and loose coupling.
- **Planned Prototype Deviation:** Media assets are served from `packages/frontend-client/public/assets/` via a single `mediaUrl()` helper and cached by the PWA service worker instead of a cloud CDN, allowing a CDN base URL to be swapped in later without changing activity code.

## 3. Relevant Software Components
- **Frontend Plugin Contract & Registry:** `packages/frontend-client/src/child-arena/activities/registry.ts` (`ActivityPlugin<C, A>`)
- **Host Container:** `packages/frontend-client/src/components/ActivityCanvas.tsx`
- **Child Board:** `packages/frontend-client/src/child-arena/ChildBoardPage.tsx`
- **Backend Activity Registry:** `packages/backend-api/src/modules/activity/activityRegistry.ts`
- **Reference Plugin:** `packages/frontend-client/src/child-arena/activities/literacy-communication/`

## 4. Implementation Mechanism
Every activity type is packaged as a self-contained folder implementing the `ActivityPlugin<C, A>` interface (`type`, `Component`, `evaluate(content, answer)`, `media(content)`, and optional `validateContent?(content)`). `ActivityCanvas` and `ChildBoardPage` look up plugins dynamically from the registry—there are no hardcoded `switch` statements across activity types, and `LearningActivity.content` stores per-type JSON in PostgreSQL so no schema migration is needed when adding new activity types.

## 5. Evaluation Methodology
1. **Teammate Production Addition (Social & Living Skills — SCR, commit `15b1371`):** Measured the isolated `git diff` when Saw Cheng Rui added the `SOCIAL` activity plugin (`SocialActivity.tsx`, `social.evaluate.ts`, `social.types.ts`, `index.ts`, SVG flashcards, and tests) using `HOW_TO_ADD_ACTIVITY.md`, and verified live end-to-end execution (`Pick the Happy Face` -> `Attempt saved`, stars incremented).
2. **Timed Live-Demo Experiment (Shape Matching — TWN, branch `exp/twn-shape-matching`, commit `b18d65f`):** Kept separate from `main`; timed adding a 4th activity (`Circle`, `Square`, `Triangle`) from baseline `4eaa9e3` and verified with `git diff --stat` and `ActivityCanvas` tests.

## 6. Actual Measured Results

### A. Production Plugin Addition: Social & Living Skills (`15b1371^...15b1371`)
- **Files Changed:** `12` files (`10` new plugin/SVG/test files + `2` registry files), `453 insertions(+)`, `0 deletions(-)`
  - `packages/frontend-client/src/child-arena/activities/registry.ts` (`+3 / -0`)
  - `packages/backend-api/src/modules/activity/activityRegistry.ts` (`+27 / -0`)
  - New `social-living-skills/` plugin, 4 SVG assets, `SocialActivity.test.tsx`, and `socialPlugin.test.ts` (`423` lines)
- **Changes to `auth/`, `progress/`, `reporting/`, `ActivityCanvas`, `ChildBoardPage`, `RewardModal`, or `TeacherDashboardPage`:** **`0` files, `0` lines**.
- **Live Integration Verified:** `Pick the Happy Face` (`act-soc-1`) rendered via `ActivityCanvas`, evaluated the answer (`Score: 100%`), saved the attempt via `POST /api/attempts`, and updated the child's total stars (`6 -> 9 Stars`).

### B. Timed Experiment: Shape Matching (`4eaa9e3...b18d65f`, `exp/twn-shape-matching`)

| Metric | Target | Measured Result |
| :--- | :--- | :--- |
| Implementation duration | `< 5 minutes` | **3 min 51 sec** (`230.7s`) |
| New plugin files added | New folder only | **5 files** (`shape-matching/*`) |
| Existing files modified | Registry only | **2 files** (`registry.ts` +2/-0, `activityRegistry.ts` +19/-0) |
| Total lines changed | Minimal | **289 insertions(+), 0 deletions(-)** |
| Edits in `auth/`, `progress/`, `reporting/` | **0 lines** | **0 files, 0 lines** |
| Automated tests (before -> after) | All pass + new tests | **34/34 -> 36/36 passed** (`16` backend, `20` frontend) |

## 7. Evidence and Screenshots
```text
# git diff --stat 15b1371^...15b1371 (Social & Living Skills)
 .../activity/__tests__/socialPlugin.test.ts        |  35 +++++
 .../src/modules/activity/activityRegistry.ts       |  27 ++++
 .../public/assets/flashcards-svg/{brush-teeth,emotion-happy,emotion-sad,sleep}.svg | 34 ++++
 .../src/child-arena/activities/registry.ts         |   3 +
 .../activities/social-living-skills/*              | 354 +++++++++++++++++++++
 12 files changed, 453 insertions(+)
```
- `screenshots/child-board-desktop.png` — Child Learning Board verified in browser (`1920x1080`).

## 8. Conclusion and Limitations
- **Conclusion:** Both SCR's production `SOCIAL` plugin (`453` insertions across `12` files, `0` cross-module edits) and TWN's timed `SHAPE_MATCHING` experiment (`3 min 51 sec`, `0` cross-module edits) confirm that new activity types integrate cleanly through the `ActivityPlugin<C, A>` registry without modifying `auth/`, `progress/`, `reporting/`, `ActivityCanvas`, or `ChildBoardPage`.
- **Remaining Pending Work (Teammates):**
  - **Numeracy & Cognitive plugin (LHB):** Not yet merged; its PR diff stats will be added here once merged.
  - **Teacher Dashboard & Reporting (NHS):** `teacher-arena/` and `reporting/` remain to be completed by NHS.
