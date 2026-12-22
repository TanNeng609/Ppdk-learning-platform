# How to Add a New Activity Type

The Activity Plugin Framework maps Assignment 1's abstract `LearningActivity` class and its specializations (`LiteracyAndCommActivity`, `NumeracyAndCognitiveActivity`, `SocialAndLivingSkillActivity`) to a uniform `ActivityPlugin<C, A>` contract.

Adding a new activity type requires **zero edits** to `auth/`, `progress/`, `reporting/`, `ChildBoardPage`, or `ActivityCanvas`.

---

## 1. Create a New Activity Folder

Create `packages/frontend-client/src/child-arena/activities/<activity-name>/` with:
- `<name>.types.ts` — TypeScript interfaces for `content` (`C`) and `answer` (`A`)
- `<name>.evaluate.ts` — pure answer evaluation function (`evaluate(content, answer)`)
- `<Name>Activity.tsx` — accessible React UI component (touch targets `>= 64px`, spoken audio support, high contrast)
- `index.ts` — exports the `ActivityPlugin<C, A>` object

---

## 2. Implement the `ActivityPlugin<C, A>` Contract

```ts
export interface ActivityPlugin<C = Record<string, unknown>, A = unknown> {
  type: string; // Unique discriminator, e.g. 'NUMERACY', 'SOCIAL'
  Component: React.FC<{ content: C; onAnswer(a: A): void }>;
  evaluate(content: C, answer: A): { correct: boolean; accuracy: number };
  media(content: C): string[]; // Paths resolved via mediaUrl() for PWA precaching
  validateContent?(content: unknown): boolean; // Optional runtime guard used by ActivityCanvas
}
```

- **Assignment 1 Mapping:**
  - `ActivityCanvas` handles `startActivity()` timing and `submitCompletion(score, time)` via `onComplete`.
  - `Component` handles `playAudioVisualPrompt()` and child touch interaction.
  - `evaluate()` replaces subclass-specific evaluation methods (`evaluatePronunciation`, `evaluateCountingOrPuzzle`, `evaluateSocialChoice`).

---

## 3. Register on the Frontend (1 Line)

In `packages/frontend-client/src/child-arena/activities/registry.ts`:

```ts
registerFrontendActivityPlugin(yourPlugin);
```

> **Note:** Registering a duplicate `type` throws an error unless `{ overwrite: true }` is explicitly passed.

---

## 4. Register on the Backend

In `packages/backend-api/src/modules/activity/activityRegistry.ts`:

```ts
registerActivityPlugin({
  type: 'YOUR_TYPE',
  displayName: 'Your Activity Display Name',
  validateContent(content) { /* return boolean */ },
  evaluate(content, answer) { /* return { correct, accuracy } */ },
});
```

---

## 5. Test & Verify Zero Cross-Module Edits

1. Add unit tests for `evaluate()`, `media()`, and `getActivityPlugin('<YOUR_TYPE>')` (see `activities/__tests__/registry.test.ts`).
2. Run:
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```
3. Verify isolation for Modifiability evidence:
   ```bash
   git diff --stat main...HEAD
   ```
   Confirm `0` lines changed in `packages/backend-api/src/modules/auth/`, `progress/`, and `reporting/`.
