import type {
  LiteracyActivityContent as BaseContent,
  LiteracyAnswer as BaseAnswer,
} from '@ppdk/database';
import type { GardenSubmission, Pack } from './word-garden/rounds';

export type { LiteracyOption, LiteracyQuestion } from '@ppdk/database';

// These fields are local to the renderer. The API still receives a normal scored attempt.
export type LiteracyActivityContent = BaseContent & { gardenPack?: Pack };
export type LiteracyAnswer = BaseAnswer & { garden?: GardenSubmission };
