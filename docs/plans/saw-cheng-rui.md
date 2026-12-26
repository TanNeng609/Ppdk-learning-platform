# Saw Cheng Rui: login, security and child UI

**Use case:** UC1. **Quality attributes:** Security, and Usability/Accessibility.
Read [README.md](README.md) first. **Login comes first, because the full app cannot be tested without it.**

## Already there

- `requireAuth` and `requireRole` work and are on every route.
- `authController.ts` has empty routes. `VisualLoginPage.tsx` is a placeholder. `BigButton` works.
- Demo accounts are in the root `README.md`. Every child's PIN is `1-2-3`.

## Task 1: Login API

Branch `feat/scr-auth-api`. Files: `packages/backend-api/src/modules/auth/`.

1. Install: `npm install bcryptjs --workspace=packages/backend-api` and `npm install -D @types/bcryptjs --workspace=packages/backend-api`.
2. Add `authRepository.ts` and `authService.ts`, then fill in the four routes using the shapes in the README.
3. Compare passwords and PINs with bcrypt. Put `sub`, `role` and `fullName` in the token, and use `jwtExpiresIn` from `securityConfig.ts`.
4. Give the same error message for a wrong email and a wrong password.
5. Lock the child's login for 5 minutes after 5 wrong PINs and return 423. This needs a new `lockedUntil DateTime?` field on `ChildProfile`, so agree on the migration with Wei Neng. A correct PIN resets the count.

**Done when:** tests cover correct login, wrong password, wrong PIN and lockout.

## Task 2: Login page

Branch `feat/scr-login-page`. Files: `pages/visual-login/`, `App.tsx`, `CommonNavBar.tsx`.

1. Child: tap an avatar, then tap 3 pictures. Each picture stands for a number, so the PIN sent is `"1-2-3"`.
2. Teacher: a separate email and password form.
3. After login, save `ppdk_token` and `ppdk_user`. For a child, also call `setSensoryPreference(sensoryPref)`. Then open `/child` or `/teacher`.
4. Add logout, which clears both items.
5. Send users without the right role back to `/login`, and hide teacher links from children.
6. Add the avatar pictures the demo data expects in `public/assets/avatars/`: `cat.svg`, `rabbit.svg`, `panda.svg`, `owl.svg`, `lion.svg`.

**Done when:** Adam can log in without reading, and a child cannot open `/teacher`.

## Task 3: Child UI kit

Branch `feat/scr-ui-kit`. Files: `components/`.

1. Add `IconCard`, `AudioButton` and `PageShell`, with touch targets of at least 64 px.
2. Tell Luqmaan and Wei Neng when it is merged so all child screens look the same.

## Task 4: Social and Living Skills activity

Branch `feat/scr-social-activity`, in its own pull request.

1. Follow `child-arena/activities/HOW_TO_ADD_ACTIVITY.md` with type `SOCIAL`. The content shape is in the seed file (`act-soc-1`, `act-soc-2`).
2. Use Wei Neng's audio helper for the spoken instruction.
3. Add the pictures in `public/assets/flashcards-svg/`: `emotion-happy.svg`, `emotion-sad.svg`, `brush-teeth.svg`, `sleep.svg`.
4. Change nothing in `auth/`, `progress/` or `reporting/`. Send the output of `git diff --stat main...HEAD` to Wei Neng for the modifiability evidence.

## Task 5: Evidence

- `security.md`: a test that calls every teacher route with no token (401), a child token (403) and a teacher token (allowed).
- `usability.md`: Lighthouse accessibility score (target 90 or more), axe report (target 0 critical issues), and a screenshot of button sizes.

**Your video part:** login, a child being refused a teacher page, and the accessibility features.
