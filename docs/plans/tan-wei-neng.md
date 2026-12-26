# Tan Wei Neng: shared audio, child board and documentation

**Use case:** UC2. **Quality attribute:** Modifiability.
Read [README.md](README.md) first. Most of your part is done. **The audio helper comes first, because two new activities need it.**

## Already there

- Repo, CI, database, activity API, plugin system, child board, Literacy activity and `modifiability.md`.

## Task 1: Shared audio helper

Branch `feat/twn-audio-helper`.

1. Move `speakPrompt` and `playPositiveChime` from `LiteracyActivity.tsx` to `src/utils/audio.ts`.
2. Reuse one `AudioContext`. The code now makes a new one for every correct answer, which is slower and can hit browser limits.
3. Decide on the audio files. The seed data names files such as `audio-prompts/tap-cat.mp3`, but none exist. Either record them, or keep the browser voice and say so in the docs.

**Done when:** Literacy still works, and Luqmaan and Cheng Rui can import the helper.

## Task 2: Child board

Branch `feat/twn-child-board`. File: `child-arena/ChildBoardPage.tsx`.

1. Show the child's stars and badges from `GET /children/me/rewards` (Luqmaan).
2. On load, get `sensoryPref` from `GET /auth/me` (Cheng Rui) and save it with `setSensoryPreference`, so the teacher's changes take effect.
3. Show friendly names instead of `LITERACY` and `NUMERACY`.
4. Remove the "once SCR's login is connected" message when login is merged.

## Task 3: Review shared changes

- Review pull requests that change `schema.prisma`, `types.ts` or an activity registry. The first is Cheng Rui's `lockedUntil` field.
- Check on GitHub that `main` is protected: pull request, passing CI and one approval required.

## Task 4: Documentation and evidence

1. Add the five Assignment 1 diagrams to `docs/architecture/`.
2. Update `modifiability.md` with the change counts for the Numeracy and Social pull requests, and remove the old "currently stubs" note.
3. At the end, follow the README on a computer that has never run the project, and fix anything that fails.

**Your video part:** a code tour next to the Development View, then adding a new activity live. Practise on `exp/twn-shape-matching`, and do not merge that branch before recording.
