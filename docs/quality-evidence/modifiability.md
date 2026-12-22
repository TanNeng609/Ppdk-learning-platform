# Quality Attribute Evidence: Modifiability and Extensibility

## 1. Quality Attribute
**Modifiability and Extensibility** — Adding a new interactive learning activity type to the PPDK Digital Learning Platform without modifying unrelated modules (`auth/`, `progress/`, `reporting/`, reward calculation, or teacher dashboard code).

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
Every activity type is packaged as a self-contained folder implementing the `ActivityPlugin<C, A>` interface:
- `type`: unique activity discriminator string (e.g., `'LITERACY'`, `'SHAPE_MATCHING'`)
- `Component`: React component rendering the prompt, visual choices, and audio controls
- `evaluate(content, answer)`: pure evaluation function returning `{ correct, accuracy }`
- `media(content)`: asset paths for service worker precaching
- `validateContent?(content)`: runtime content guard used by `ActivityCanvas`

`ActivityCanvas` and `ChildBoardPage` look up plugins dynamically from the registry—there are no hardcoded `switch` statements across activity types, and `LearningActivity.content` stores per-type JSON in PostgreSQL so no schema migration is needed for new activity types.

## 5. Evaluation Methodology
1. Recorded a clean baseline commit (`4eaa9e3`) on `feat/twn-modifiability-evidence` and verified all baseline tests (`16` backend, `18` frontend).
2. Created a separate experiment branch (`exp/twn-shape-matching`) and timed the end-to-end addition of a new **Shape Matching** activity (`Circle`, `Square`, `Triangle` SVG choices, spoken prompt, replay audio, and answer evaluation) following `HOW_TO_ADD_ACTIVITY.md`.
3. Ran `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` on the experiment branch.
4. Inspected `git diff --stat`, `git diff --name-only`, and `git diff --numstat` between `4eaa9e3` and `b18d65f`.

## 6. Actual Measured Results

| Metric | Target | Measured Result |
| :--- | :--- | :--- |
| Implementation duration | `< 5 minutes` | **3 min 51 sec** (`230.7s`) |
| New plugin files added | New folder only | **5 files** (`shape-matching/*`) |
| Existing files modified | Registry only | **2 files** (`registry.ts` +2/-0, `activityRegistry.ts` +19/-0) |
| Total lines changed | Minimal | **289 insertions(+), 0 deletions(-)** |
| Edits in `auth/`, `progress/`, `reporting/` | **0 lines** | **0 files, 0 lines** |
| Edits in `ChildBoardPage`, `ActivityCanvas`, `RewardModal`, `TeacherDashboardPage` | **0 lines** | **0 files, 0 lines** |
| Automated tests (before -> after) | All pass + new tests | **34/34 -> 36/36 passed** (`16` backend, `20` frontend) |

## 7. Evidence and Screenshots

### Git Diff Output (`git diff --stat 4eaa9e3...b18d65f`)
```text
 .../src/modules/activity/activityRegistry.ts       |  19 +++
 .../src/child-arena/activities/registry.ts         |   2 +
 .../shape-matching/ShapeMatchingActivity.tsx       | 137 +++++++++++++++++++++
 .../__tests__/shapeMatching.test.tsx               |  85 +++++++++++++
 .../child-arena/activities/shape-matching/index.ts |  18 +++
 .../activities/shape-matching/shape.evaluate.ts    |  12 ++
 .../activities/shape-matching/shape.types.ts       |  16 +++
 7 files changed, 289 insertions(+)
```

### Captured Application Screenshots
- `screenshots/child-board-desktop.png` — Child Learning Board verified in browser (`1920x1080`, zero horizontal overflow).

## 8. Conclusion and Limitations
- **Conclusion:** The plugin architecture meets all modifiability targets (`3 min 51 sec`, `0` lines changed in `auth/`, `progress/`, `reporting/`, reward, or dashboard code, and all `36/36` tests passing).
- **Current Limitations (Pending Teammate Integration):**
  - The 3rd curriculum activity (**Social and Living Skills**, owned by SCR) and 2nd curriculum activity (**Numeracy and Cognitive**, owned by LHB) have not yet been added by their owners; their PR diff stats will be appended here once merged.
  - Because `POST /api/auth/child/login` (SCR), `POST /api/attempts` (LHB), and `queueManager.ts` (TKJ) are currently stubs, live end-to-end persistence from the Child Board to Teacher Dashboard is not yet active.
