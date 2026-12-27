import type { LearningActivityDTO } from '@ppdk/database';
import type { Pack } from './rounds';

export function gardenPack(activity: LearningActivityDTO): Pack | null {
  if (activity.type !== 'LITERACY') return null;
  if (activity.id === 'act-lit-1') return 'animals';
  if (activity.id === 'act-lit-2') return 'fruit';
  return null;
}
