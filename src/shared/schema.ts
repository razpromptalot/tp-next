import { z } from 'zod';

import type { Activity, ProjectPlan, Stage } from './types';

export const activitySchema: z.ZodType<Activity> = z.lazy(() =>
  z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    startUtc: z.string().datetime(),
    endUtc: z.string().datetime(),
    timezone: z.string().min(1),
    owner: z.string().trim().optional(),
    notes: z.string().trim().optional(),
    children: z.array(activitySchema),
  }),
) as z.ZodType<Activity>;

export const stageSchema: z.ZodType<Stage> = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  activities: z.array(activitySchema),
});

export const projectPlanSchema: z.ZodType<ProjectPlan> = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  timezone: z.string().min(1),
  locale: z.enum(['sv-SE', 'en-US']),
  stages: z.array(stageSchema),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const chatPlanRequestSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  project: projectPlanSchema,
});

export const chatPlanResponseSchema = z.object({
  reply: z.string().min(1),
  project: projectPlanSchema,
  mode: z.enum(['openai', 'fallback']),
});

export type ChatPlanEnvelope = z.infer<typeof chatPlanResponseSchema>;
