import { z } from 'zod';

export const teacherLoginSchema = z.object({
  email: z.string().trim().min(1).max(255),
  password: z.string().min(1).max(200),
});

export const childLoginSchema = z.object({
  avatarId: z.string().trim().min(1).max(100),
  pin: z.string().trim().min(1).max(50),
});

export type TeacherLoginInput = z.infer<typeof teacherLoginSchema>;
export type ChildLoginInput = z.infer<typeof childLoginSchema>;
