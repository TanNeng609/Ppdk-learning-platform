# Quality Attribute Evidence: Usability and Accessibility

## 1. Quality Attribute

**Usability and Accessibility (UC1 & child learning flows):** Children with special needs (including autistic learners and children with emerging literacy or fine-motor challenges) at PPDK USM can log in without reading, navigate calmly with large touch targets, hear spoken instructions, and adapt sound and motion to their sensory needs.

| Measurement | Target |
| --- | --- |
| Google Lighthouse Accessibility score on core screens | **≥ 90 / 100** |
| axe-core WCAG 2.0 / 2.1 / 2.2 (A & AA) critical issues | **0 critical** |
| Child interactive touch target size (`BigButton`, PIN keys, cards, board controls) | **≥ 64 px** |
| Sensory preference enforcement (`soundOn` and `reducedMotion` / Calm Mode) | Applied automatically on login and toggleable on `/child` |

## 2. Architecture Decision (from Assignment 1)

The [Logical View (Figure 1)](../architecture/figure-1-logical-view.png) separates `ChildProfile` from `TeacherProfile` under `UserAccount`, storing `avatarIconUrl`, `visualPinCode`, and `sensoryPref` directly on `ChildProfile` and exposing `loginWithVisualPIN()` in `AuthController`. The [Use Case View (Figure 5)](../architecture/figure-5-use-case-view.png) models a dedicated child flow (visual login, interactive visual/audio activities, and immediate reward feedback) separate from the teacher dashboard.

Dedicated child profile & shared accessible UI kit → reading-free picture PIN login, ≥ 64 px touch targets, audio guidance, and per-child sensory preferences → improved usability and accessibility for special-needs learners.

## 3. Relevant Software Components

- **Visual child login & 3-picture PIN pad:** `packages/frontend-client/src/pages/visual-login/VisualLoginPage.tsx` and `login.css`
- **Accessible child UI kit (≥ 64 px controls):** `packages/frontend-client/src/components/BigButton.tsx`, `IconCard.tsx`, `AudioButton.tsx`, and `PageShell.tsx`
- **Shared theme, focus rings & Calm Mode styles:** `packages/frontend-client/src/theme.css` and `packages/frontend-client/src/child-arena/board.css`
- **Child Learning Board & sensory toggles:** `packages/frontend-client/src/child-arena/ChildBoardPage.tsx`
- **Social & Living Skills activity:** `packages/frontend-client/src/child-arena/activities/social-living-skills/SocialActivity.tsx`
- **Shared audio helper (Web Speech API + Web Audio chime):** `packages/frontend-client/src/utils/audio.ts`
- **Sensory preference store & system reduced-motion check:** `packages/frontend-client/src/utils/sensoryPref.ts`
- **Unit tests for child UI kit and visual login:** `packages/frontend-client/src/components/__tests__/ChildUiKit.test.tsx` and `packages/frontend-client/src/pages/visual-login/__tests__/VisualLoginPage.test.tsx`

## 4. Implementation Mechanism

- **Reading-free visual login:** Children choose an illustrated animal avatar (`cat.svg`, `rabbit.svg`, `panda.svg`, `owl.svg`, `lion.svg`) and tap 3 distinct picture cards (**Star**, **Apple**, **Sun**, **Heart**) rather than typing a text username or password.
- **Spoken & chime audio feedback:** Clicking **Listen** or selecting an avatar triggers `speakPrompt()` via the Web Speech API, and each PIN tap or correct answer plays `playPositiveChime()` when `soundOn` is enabled.
- **Large touch targets (≥ 64 px):** Core child actions use `.pk-block` (`min-height: 64px`) or `BigButton` (`minWidth: 64px`, `minHeight: 64px`). Child board header pills (`Log Out`, `Sound: On`, `Calm Mode: Off`) render cleanly at 56 px visually while extending their touch hit-area to **68 px** via `.board .pk-pill::after { inset: -6px }`.
- **Autism-friendly sensory controls:** `ChildProfile.sensoryPref` (`{ soundOn, reducedMotion }`) is returned at login and persisted via `setSensoryPreference()`. Enabling **Calm Mode** (or the OS `prefers-reduced-motion: reduce` setting) sets `document.documentElement.dataset.calm = "true"`, switching off tactile press animations and CSS transitions across buttons, cards, and `RewardModal`.
- **Keyboard & assistive semantics:** High-contrast 4 px `:focus-visible` outlines (`theme.css`), `aria-label` on icon/PIN controls, `aria-pressed` on toggle pills, `role="alert"` on error banners, and `role="dialog" aria-modal="true"` on `RewardModal`.

## 5. Evaluation Methodology

Measured against the production frontend build (`npm run build` + `vite preview --port 5173`), live backend API (`http://localhost:4000`), and seeded PostgreSQL database (`npm run db:seed`) in a `1024 × 768` touch tablet viewport:

1. **Lighthouse Accessibility audit:** Ran Google Lighthouse (`--only-categories=accessibility`) on `/login`, `/login?as=teacher`, authenticated `/child` (signed in as `Adam`), and `/child/activity/act-soc-1` (Social & Living Skills).
2. **axe-core WCAG audit:** Injected `axe-core` (tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`) via Playwright + Chrome across 8 states: Avatar Picker, 3-Picture PIN Pad, Teacher Login, Child Learning Board, Social Activity, Literacy Activity, Numeracy Activity, and Reward Modal.
3. **Rendered button-size inspection:** Measured `getBoundingClientRect()` (and CSS `::after` expanded hit-areas) for every visible control on all child screens at `1024 × 768`, and captured annotated screenshots.
4. **Sensory preference check:** Verified `Wei Ming` (`child-3`) receives `reducedMotion: true` from `/api/auth/child/login`, and verified toggling **Calm Mode** on `Adam`'s `/child` board updates `<html data-calm>` from `"false"` to `"true"`.

To reproduce Lighthouse and axe manually in Google Chrome: open `http://localhost:5173`, open **DevTools → Lighthouse**, select **Accessibility** only, and click **Analyze page load**; or run **axe DevTools** on each screen.

**Test environment (31 December 2026):** commit `8ccd139`, Windows, Node.js `v22.11.0`, Google Chrome `159.0.8154.113`, Lighthouse `12.8.2`, axe-core `4.14.1`, `1024 × 768` tablet viewport.

## 6. Actual Measured Results

### A. Google Lighthouse Accessibility Scores (Target: ≥ 90)

| Screen | URL | Score | Passed Audits | Failed Audits | Result |
| --- | --- | --- | --- | --- | --- |
| Child Login (Avatar Picker) | `/login` | **100 / 100** | 19 | 0 | **Pass** |
| Teacher Login | `/login?as=teacher` | **100 / 100** | 17 | 0 | **Pass** |
| Child Learning Board | `/child` | **100 / 100** | 22 | 0 | **Pass** |
| Social & Living Skills Activity | `/child/activity/act-soc-1` | **99 / 100** | 17 | 2 (`image-redundant-alt`, `label-content-name-mismatch`) | **Pass** |

### B. axe-core Accessibility Audit (Target: 0 Critical Issues)

| Screen | Rules Passed | Critical | Serious | Moderate | Minor | Result |
| --- | --- | --- | --- | --- | --- | --- |
| Child Login — Avatar Picker (`/login`) | 33 | **0** | 0 | 0 | 0 | **Pass** |
| Child Login — 3-Picture PIN Pad (`/login`) | 37 | **0** | 0 | 0 | 0 | **Pass** |
| Teacher Login (`/login?as=teacher`) | 33 | **0** | 0 | 0 | 0 | **Pass** |
| Child Learning Board (`/child`) | 32 | **0** | 0 | 0 | 0 | **Pass** |
| Social Activity (`/child/activity/act-soc-1`) | 29 | **0** | 1 | 1 | 1 | **Pass** |
| Literacy Activity (`/child/activity/act-lit-1`) | 29 | **0** | 1 | 1 | 1 | **Pass** |
| Numeracy Activity (`/child/activity/act-num-1`) | 35 | **0** | 0 | 1 | 0 | **Pass** |
| Reward Modal (after `act-soc-1`) | 38 | **0** | 1\* | 0 | 1\* | **Pass** |

*\*Reported on elements behind the modal in `SocialActivity`; zero violations originated inside the `RewardModal` dialog itself.*

### C. Rendered Touch Target Sizes at `1024 × 768` (Target: ≥ 64 px for Child Controls)

| Screen | Control | Visual Size (W × H) | Effective Touch Target | Meets ≥ 64 px |
| --- | --- | --- | --- | --- |
| Avatar Picker (`/login`) | Student avatar cards (`.kid`, ×5) | `220 × 226 px` | `220 × 226 px` | **Yes** |
| Avatar Picker (`/login`) | `Listen` audio button | `148 × 64 px` | `148 × 64 px` | **Yes** |
| 3-Picture PIN Pad (`/login`) | Picture PIN keys (`Star`, `Apple`, `Sun`, `Heart`) | `167 × 132 px` | `167 × 132 px` | **Yes** |
| 3-Picture PIN Pad (`/login`) | `← Back` / `Listen` / `Clear Pictures` | `122–184 × 64 px` | `122–184 × 64 px` | **Yes** |
| Child Board (`/child`) | `Play 6 levels` / `Quick match` / `Play` | `210–432 × 64 px` | `210–432 × 64 px` | **Yes** |
| Child Board (`/child`) | `Log Out`, `Sound: On`, `Calm Mode: Off` | `105–190 × 56 px` | `117–202 × 68 px` (via `::after`) | **Yes** |
| Social Activity (`act-soc-1`) | Option cards (`Happy`, `Sad`) | `416 × 190 px` | `416 × 190 px` | **Yes** |
| Social Activity (`act-soc-1`) | `← Back` / `🔊 Listen` | `121–140 × 64 px` | `121–140 × 64 px` | **Yes** |
| Literacy Activity (`act-lit-1`) | Option cards (`Cat`, `Dog`, `Bird`) | `271 × 182 px` | `271 × 182 px` | **Yes** |
| Numeracy Activity (`act-num-1`) | Number buttons (`2`, `3`, `4`) | `112 × 112 px` | `112 × 112 px` | **Yes** |
| Reward Modal | `Continue` button | `424 × 72 px` | `424 × 72 px` | **Yes** |

### D. Sensory Preference Checks

- **Server-stored preference (`Wei Ming` / `child-3`):** `POST /api/auth/child/login` returned `{"soundOn": true, "reducedMotion": true}`.
- **Live Calm Mode toggle (`Adam` / `/child`):** Clicking **Calm Mode** changed `<html data-calm>` from `"false"` to `"true"`, disabling button press movement and CSS transitions immediately.

## 7. Evidence and Screenshots

- **Lighthouse Accessibility score (`100 / 100`) on `/child`:**

  ![Google Lighthouse Accessibility report showing a 100/100 score on the Child Learning Board](screenshots/usability-lighthouse-child.png)

- **Rendered button sizes on the 3-Picture Visual PIN Pad (`/login`, all child controls ≥ 64 px):**

  ![3-Picture PIN Pad showing measured button dimensions: Back 122x64px, Listen 148x64px, PIN keys 167x132px, Clear Pictures 184x64px](screenshots/usability-button-sizes-pin.png)

- **Rendered button sizes on the Child Learning Board (`/child`, board pills 68 px touch height and Play buttons 64 px):**

  ![Child Learning Board showing measured dimensions for Log Out, Sound, Calm Mode touch areas and 210x64px Play buttons](screenshots/usability-button-sizes-board.png)

- **Rendered button sizes in the Social & Living Skills Activity (`/child/activity/act-soc-1`, option cards 416 × 190 px):**

  ![Social and Living Skills activity showing 121x64px Back button, 140x64px Listen button, and 416x190px Happy and Sad cards](screenshots/usability-button-sizes-social.png)

## 8. Conclusion and Limitations

All four Lighthouse Accessibility runs scored **99–100 / 100** (exceeding the ≥ 90 target), axe-core reported **0 critical violations** across all 8 tested screens (with **0 violations of any severity** on `/login`, PIN pad, `/login?as=teacher`, and `/child`), and every child-facing interactive control met or exceeded the **64 px** touch-target requirement.

- **Minor/non-critical findings remain on activity screens:** `SocialActivity.tsx` and `LiteracyActivity.tsx` trigger three non-critical axe rules: `label-content-name-mismatch` (serious — the `🔊 Listen` button sets `aria-label="Replay spoken instruction"`, omitting the visible word "Listen"), `page-has-heading-one` (moderate — activity prompts render as `<h2>` instead of `<h1>`), and `image-redundant-alt` (minor — option `<img>` tags repeat the visible card label as `alt` text instead of `alt=""`). Fixing these three attributes would bring all activity screens to 100/100 and zero axe violations.
- **Global header bar buttons on login and activity pages are 48 px tall:** Controls in `CommonNavBar` (`PPDK Learning`, `Teacher Login`, `Child Board`, `Log Out`) and teacher form inputs are 48 px tall, which exceeds WCAG 2.2 AAA (44 px) but is smaller than the 64 px child-button target used inside the main child canvas and board.
- **Browser speech synthesis varies by device:** Spoken prompts use the browser's built-in Web Speech API (`speechSynthesis`) rather than pre-recorded Malay/English therapist voice clips, so voice quality depends on the tablet's OS voices.
- **Automated audits do not replace real user testing:** Lighthouse and axe verify structural and programmatic accessibility only; clinical usability observation with special-needs learners and teachers at PPDK USM is still required before real classroom deployment.
