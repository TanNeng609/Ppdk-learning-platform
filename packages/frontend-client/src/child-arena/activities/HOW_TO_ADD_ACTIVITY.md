# How to Add a New Activity Type

Follow these steps to add a new activity plugin without modifying `progress/`, `reporting/`, or `auth/`:

1. **Create a new activity folder**
   Create `packages/frontend-client/src/child-arena/activities/<activity-name>/` with:
   - `<Name>.types.ts` — content and answer TypeScript interfaces
   - `<Name>.evaluate.ts` — pure answer evaluation function
   - `<Name>Activity.tsx` — accessible React UI component (touch targets >= 64px, spoken audio support)
   - `index.ts` — exports the `ActivityPlugin<C, A>` object

2. **Implement the `ActivityPlugin<C, A>` contract**
   - `type`: unique uppercase key (e.g. `'NUMERACY'`, `'SOCIAL'`)
   - `Component`: React component accepting `{ content, onAnswer }`
   - `evaluate(content, answer)`: returns `{ correct: boolean; accuracy: number }`
   - `media(content)`: returns media URLs (via `mediaUrl()`) for service worker precaching

3. **Register the frontend plugin**
   Add 1 line in `packages/frontend-client/src/child-arena/activities/registry.ts`:
   ```ts
   registerFrontendActivityPlugin(yourPlugin);
   ```

4. **Register the backend plugin**
   Add 1 registration in `packages/backend-api/src/modules/activity/activityRegistry.ts` with `validateContent` and `evaluate`.

5. **Test the new activity**
   - Add unit tests for `evaluate()` and `getActivityPlugin('<TYPE>')` (see `activities/__tests__/registry.test.ts`).
   - Run `npm test`, `npm run lint`, and `npm run typecheck`.
   - Verify `git diff --stat` shows `0` lines changed in `progress/`, `reporting/`, and `auth/`.
