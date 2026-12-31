# Quality Attribute Evidence: Security

## 1. Quality Attribute

**Security (authentication and role-based access control):** Only people who have logged in can reach the children's data. A child cannot use the teacher's functions, and a teacher sees only the children in their own class. The platform holds learning records of children with special needs, so these must stay private.

| Measurement | Target |
| --- | --- |
| Protected routes that refuse a missing, forged, unsigned or expired login | All (401) |
| Routes for one role that refuse the other role | All (403) |
| Routes about one child that refuse another teacher | All (404) |
| Wrong PINs checked before a child's login is locked, even if sent together | 5 |

## 2. Architecture Decision (from Assignment 1)

The [Logical View (Figure 1)](../architecture/figure-1-logical-view.png) gives login its own module, separate from learning activities, progress and the teacher's dashboard. The [Use Case View (Figure 5)](../architecture/figure-5-use-case-view.png) separates what a child does from what a teacher does. The prototype follows both: one module issues the login token, and every route states which role may use it.

Authentication and authorisation component → role-based access control for children and teachers → improved security.

## 3. Relevant Software Components

- **Login, PIN check and lockout:** `packages/backend-api/src/modules/auth/authService.ts`
- **Login check:** `packages/backend-api/src/shared/middleware/requireAuth.ts`
- **Role check:** `packages/backend-api/src/shared/middleware/requireRole.ts`
- **Route list with the role for each route:** `packages/backend-api/src/routes/api.route.ts`
- **Own-class check:** `reportRepository.ts` and `analyticsRepository.ts` in `packages/backend-api/src/modules/reporting/`
- **Live updates:** `packages/backend-api/src/shared/services/notification.ts`
- **Page guards in the browser:** `packages/frontend-client/src/App.tsx`
- **Security test:** `packages/backend-api/src/routes/__tests__/accessControl.test.ts`

## 4. Implementation Mechanism

- **Passwords and PINs are stored as bcrypt hashes,** never as plain text.
- **A login gives a signed token** that holds the user's ID and role and ends after 8 hours. `requireAuth` checks the signature and the end time on every request.
- **Each protected route names its allowed role.** `requireRole` refuses anyone else before the controller runs.
- **The server decides whose data is used.** The child or teacher ID comes from the token, not from the request, and a teacher's queries include their own ID.
- **Another teacher's child gives 404,** the same answer as a child who does not exist, so nothing is revealed.
- **Five wrong PINs in a row lock that child's login for 5 minutes.** Each try is counted in one database step before the PIN is checked, so tries sent at the same moment cannot get past the limit. A wrong email and a wrong password give the same message.
- **The browser also sends users without the right role back to the login page.** This is for convenience. The server's checks are the real protection.

## 5. Evaluation Methodology

Run this with the test database from `docs/plans/README.md` running:

```bash
npm test --workspace=packages/backend-api -- src/routes --reporter=verbose
```

The test sends real HTTP requests through the complete API and a PostgreSQL test database, with two teachers who have one child each.

1. **Route list:** compare the API's own list of routes with the list in the test. A new route fails the test until someone states who may use it.
2. **Bad logins:** call each of the 12 protected routes with no token, a token signed with another key, an unsigned token and an expired token.
3. **Wrong role:** call each of the 10 routes meant for one role with a valid token of the other role.
4. **Right role:** call each route with the right role, and check that no reply contains a password or PIN hash.
5. **Another class:** use teacher A's token on teacher B's child, and as a child open and submit an activity that was not assigned.
6. **PIN lockout:** send 5 wrong PINs one after another, then the right PIN, then log in as a different child.
7. **Simultaneous guesses:** send 40 wrong PINs for one child at the same moment and count how many the server really checks.

One check was made separately, outside the test:

8. **Browser:** open the 4 teacher pages in Microsoft Edge as a visitor and as a child.

## 6. Actual Measured Results

Measured on 30 December 2026. All 75 automated checks passed.

| Check | Expected | Result |
| --- | --- | --- |
| API routes covered by the test | All 16 (4 public, 12 protected) | **16 of 16** |
| Bad logins refused (12 routes x 4 kinds of token) | 401 | **48 of 48** |
| Wrong role refused | 403 | **10 of 10** |
| Right role allowed, with no hash in the reply | 200 | **12 of 12 routes** |
| Teacher A on teacher B's child (plan, progress, PDF report) | 404 | **3 of 3** |
| Child opening or submitting an activity not assigned | 403, nothing saved | **2 of 2** |
| Five wrong PINs, one after another | Locked on the 5th | **401, 401, 401, 401, 423** |
| Right PIN while locked | 423 | **423** |
| Another child during the lock | 200 | **200** |
| 40 wrong PINs at the same moment | Only 5 checked, then locked | **5 checked, then locked** |
| Teacher pages opened as a visitor and as a child | Sent to login | **8 of 8** |

### A weakness found and fixed

The first run of check 7 failed. The server read the count of wrong PINs, checked the PIN and only then saved the new count, so 40 requests at once all read the same old count. A picture PIN has only 64 combinations, so the lockout has to hold.

| 40 wrong PINs at the same moment | PINs checked | Child locked |
| --- | --- | --- |
| Before the fix | 40 | No |
| After the fix (8 runs, same result each time) | **5** | **Yes** |

## 7. Evidence and Screenshots

- Automated test: `packages/backend-api/src/routes/__tests__/accessControl.test.ts`. The refusal checks need no database, so they also run in CI on every pull request.
- The child's login page after five wrong PINs:

  ![Login page saying: Too many tries. Please wait 5 minutes and try again.](screenshots/security-pin-lockout.png)

## 8. Conclusion and Limitations

Every protected route refused bad logins and the wrong role, and teachers could not reach another class. The PIN lockout held both for guesses one after another and for guesses sent at the same moment.

- **Anyone can lock a child out for 5 minutes** by entering 5 wrong PINs. This is the cost of limiting guesses.
- **Teacher login has no limit on wrong passwords.**
- **The login page lists children's names and pictures without a login,** because children who cannot read choose their own picture. A real deployment should limit this list to the centre's network or devices.
- **Logging out removes the token from the browser only.** A copied token would keep working until its 8 hours end.
- **This is a functional check of access rules, not a full penetration test.** The demo runs without HTTPS on one computer. A real deployment needs HTTPS and its own secret signing key.
