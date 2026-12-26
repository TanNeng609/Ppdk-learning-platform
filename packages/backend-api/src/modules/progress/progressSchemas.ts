import { z } from 'zod';

export const attemptSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),
  activityId: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),
  accuracyScore: z.number().min(0).max(100),
  durationSec: z.number().int().positive().max(86_400),
  completedAt: z.string().datetime({ offset: true }),
  syncedFromOffline: z.boolean().optional(),
});

export const syncSchema = z.object({
  attempts: z.array(attemptSchema).min(1).max(100),
});
