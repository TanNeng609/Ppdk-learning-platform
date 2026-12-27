import { z } from 'zod';

export const planSchema = z.object({
  assignments: z
    .array(
      z.object({
        activityId: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),
        difficultyLevel: z.number().int().min(1).max(3),
      }),
    )
    .max(100)
    .refine((items) => new Set(items.map((item) => item.activityId)).size === items.length, {
      message: 'Each activity can only be assigned once',
    }),
  sensoryPref: z.object({ soundOn: z.boolean(), reducedMotion: z.boolean() }),
});
