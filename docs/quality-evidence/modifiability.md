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
1. **Teammate Production Addition (Social & Living Skills — SCR, commit `15b1371`):** Measured the isolated `git diff` (`15b1371^...15b1371`) when Saw Cheng Rui added the `SOCIAL` activity plugin (`SocialActivity.tsx`, `social.evaluate.ts`, `social.types.ts`, `index.ts`, SVG flashcards, and tests) using `HOW_TO_ADD_ACTIVITY.md`, and verified live end-to-end execution (`Pick the Happy Face` -> `Attempt saved`, stars incremented).
2. **Teammate Production Addition (Numeracy & Cognitive Skills — LHB, PR #21, commits `0410dfb..184c1c5`):** Measured the isolated `git diff` (`0410dfb..184c1c5`) when Luqmaan Hyder Bhat added the `NUMERACY` activity plugin (`NumeracyActivity.tsx`, `numeracy.evaluate.ts`, `numeracy.types.ts`, `numeracy.css`, `index.ts`, `star.svg`, and tests), and verified live end-to-end execution (`Count the Stars (3)` / `act-num-1` -> `Attempt saved`, reward modal).
3. **Timed Live-Demo Experiment (Shape Matching — TWN, branch `exp/twn-shape-matching`, commit `b18d65f`):** Kept separate from `main`; timed adding a 4th activity (`Circle`, `Square`, `Triangle`) from baseline `4eaa9e3` and verified with `git diff --stat` and `ActivityCanvas` tests.

## 6. Actual Measured Results

### Summary Comparison

| Activity Plugin Addition | Scope | Files Changed | New Files | Existing Registry Files Modified | Insertions / Deletions | Unrelated Module Changes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Social & Living Skills** (SCR, `15b1371^...15b1371`) | Production (`SOCIAL`) | **12** | **10** | **2** | **+453 / -0** | **0 files, 0 lines** |
| **Numeracy & Cognitive Skills** (LHB, `0410dfb..184c1c5`) | Production (`NUMERACY`) | **10** | **8** | **2** | **+435 / -0** | **0 files, 0 lines** |
| **Shape Matching** (TWN, `4eaa9e3...b18d65f`) | Timed Experiment (`SHAPE_MATCHING`) | **7** | **5** | **2** | **+289 / -0** | **0 files, 0 lines** |

### A. Production Plugin Addition: Social & Living Skills (`15b1371^...15b1371`)
- **Files Changed:** `12` files (`10` new plugin/SVG/test files + `2` existing registry files), `453 insertions(+)`, `0 deletions(-)`
  - `packages/frontend-client/src/child-arena/activities/registry.ts` (`+3 / -0`)
  - `packages/backend-api/src/modules/activity/activityRegistry.ts` (`+27 / -0`)
  - New `social-living-skills/` plugin, 4 SVG assets, `SocialActivity.test.tsx`, and `socialPlugin.test.ts` (`423` lines)
- **Changes to `auth/`, `progress/`, `reporting/`, `ActivityCanvas`, `ChildBoardPage`, `RewardModal`, or `TeacherDashboardPage`:** **`0` files, `0` lines**.
- **Live Integration Verified:** `Pick the Happy Face` (`act-soc-1`) rendered via `ActivityCanvas`, evaluated the answer (`Score: 100%`), saved the attempt via `POST /api/attempts`, and updated the child's total stars (`6 -> 9 Stars`).

### B. Production Plugin Addition: Numeracy & Cognitive Skills (`0410dfb..184c1c5`, PR #21)
- **Files Changed:** `10` files (`8` new plugin/SVG/test files + `2` existing registry files), `435 insertions(+)`, `0 deletions(-)`
  - `packages/frontend-client/src/child-arena/activities/registry.ts` (`+3 / -0`)
  - `packages/backend-api/src/modules/activity/activityRegistry.ts` (`+31 / -0`)
  - New `numeracy-cognitive/` plugin (`NumeracyActivity.tsx`, `numeracy.evaluate.ts`, `numeracy.types.ts`, `numeracy.css`, `index.ts`, `NumeracyActivity.test.tsx`), `star.svg`, and `numeracyPlugin.test.ts` (`401` lines)
- **Changes to `auth/`, `progress/`, `reporting/`, `ActivityCanvas`, `ChildBoardPage`, `LiteracyActivity`, `SocialActivity`, `RewardModal`, or `TeacherDashboardPage`:** **`0` files, `0` lines**.
- **Live Integration Verified:** `Count the Stars (3)` (`act-num-1`) rendered 3 `star.svg` objects and large number choices (`2`, `3`, `4`) via `ActivityCanvas`, evaluated the response, saved the attempt via `POST /api/attempts`, and opened `RewardModal`.

### C. Timed Experiment: Shape Matching (`4eaa9e3...b18d65f`, `exp/twn-shape-matching`)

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

# git diff --stat 0410dfb..184c1c5 (Numeracy & Cognitive Skills, PR #21)
 .../activity/__tests__/numeracyPlugin.test.ts      |  33 +++++++
 .../src/modules/activity/activityRegistry.ts       |  31 ++++++
 .../public/assets/flashcards-svg/star.svg          |  19 ++++
 .../numeracy-cognitive/NumeracyActivity.tsx        |  92 +++++++++++++++++
 .../__tests__/NumeracyActivity.test.tsx            | 110 +++++++++++++++++++++
 .../activities/numeracy-cognitive/index.ts         |  12 +++
 .../activities/numeracy-cognitive/numeracy.css     |  93 +++++++++++++++++
 .../numeracy-cognitive/numeracy.evaluate.ts        |  31 ++++++
 .../numeracy-cognitive/numeracy.types.ts           |  11 +++
 .../src/child-arena/activities/registry.ts         |   3 +
 10 files changed, 435 insertions(+)
```
- `screenshots/child-board-desktop.png` — Child Learning Board verified in browser (`1920x1080`).

## 8. Conclusion and Limitations
- **Conclusion:** Both production teammate plugins—SCR's `SOCIAL` plugin (`453` insertions across `12` files, `0` cross-module edits) and LHB's `NUMERACY` plugin (`435` insertions across `10` files, `0` cross-module edits)—along with TWN's timed `SHAPE_MATCHING` experiment (`3 min 51 sec`, `0` cross-module edits), demonstrate that new activity types integrate cleanly through the `ActivityPlugin<C, A>` registry without modifying `auth/`, `progress/`, `reporting/`, `ActivityCanvas`, or `ChildBoardPage`.
- **Current Platform Scope & Limitations:** All three Assignment 1 activity types (`LITERACY`, `NUMERACY`, `SOCIAL`), Child Learning Board, Teacher Dashboard, Class Plan Editor, Class/Child Analytics, and Socket.IO Live Updates are integrated and verified on `main`. The remaining unimplemented backend feature is UC7 PDF report export (`GET /api/teacher/reports/children/:id.pdf`), which still returns HTTP `501` in `reportController.ts` and has no download button in `ChildProgressPage.tsx`.
