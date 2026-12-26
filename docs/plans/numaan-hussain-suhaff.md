# Numaan Hussain Suhaff: teacher dashboard, reports and video

**Use cases:** UC5, UC6 and UC7. **Supports:** Performance (live updates) and Security (teacher-only pages).
Read [README.md](README.md) first. **You can start now with a teacher test token** (README, section 2).

## Already there

- `reportController.ts` has empty routes, already limited to teachers. `TeacherDashboardPage.tsx` and `ProgressChart.tsx` are placeholders.
- The demo data has 1 teacher and 5 children, each with 6 activities. It has no attempts, so add a few to test charts.

**Rule for every route:** a teacher can only see their own children. Check that the child's `teacherId` matches the token's `sub`, and return 404 if not.

## Task 1: Class list and plan editor (UC5)

Branch `feat/nhs-plan-editor`. Files: `modules/reporting/`, `teacher-arena/`.

1. Add `reportRepository.ts` and `reportService.ts`.
2. `GET /teacher/children`: each child's name, avatar, current assignments and `sensoryPref`.
3. `GET /teacher/activities`: a new route listing all activities. Add it to `api.route.ts` with `requireRole('TEACHER')`.
4. `PUT /teacher/children/:id/plan`: replace the child's assignments and sensory settings in one transaction.
5. Build the page: choose a child, tick activities, set the level, and turn sound or reduced motion on or off. Saving needs `HttpClient.put` from Khang Jei.

**Done when:** a saved change shows on the child's board after it reloads.

## Task 2: Analytics (UC6)

Branch `feat/nhs-analytics`.

1. `GET /teacher/analytics/class`: stars, average accuracy and time for each child.
2. `GET /teacher/analytics/children/:id`: results by skill area (Literacy, Numeracy, Social), recent attempts and badges.
3. Build the class table and a child page using `ProgressChart`. A simple SVG bar chart is enough.

## Task 3: Live dashboard (UC6)

Branch `feat/nhs-live-dashboard`. Needs Luqmaan's live updates.

1. Install: `npm install socket.io-client --workspace=packages/frontend-client`.
2. Connect to the API address without `/api`, using `auth: { token }`.
3. On `progress:update`, update the row and chart without a page refresh. Load the data again after a reconnect. Disconnect when leaving the page.

**Done when:** the dashboard updates within about 2 seconds of a child finishing.

## Task 4: PDF report (UC7)

Branch `feat/nhs-pdf-report`.

1. Install: `npm install pdfkit --workspace=packages/backend-api` and `npm install -D @types/pdfkit --workspace=packages/backend-api`.
2. Include the child's profile, results by skill, recent attempts and badges. Reuse the service from Task 2 so the numbers match the dashboard.
3. Download it with `HttpClient.getBlob` (Khang Jei). A normal link does not work because it does not send the login token.

**Done when:** the PDF opens and its numbers match the dashboard.

## Task 5: Video and submission

1. Write a 10 to 12 minute script using the video table in our implementation plan, and share it before recording.
2. Collect a recording from each member, then edit, add captions and upload.
3. Collect each member's contribution for the 1 to 2 page information sheet.

**Your video part:** the introduction and use cases, then assigning a plan, the live dashboard and the PDF.
