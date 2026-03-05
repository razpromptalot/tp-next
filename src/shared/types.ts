export type TimelineScale = 'day' | 'hour';
export type SupportedLocale = 'sv-SE' | 'en-US';

export interface Activity {
  id: string;
  name: string;
  startUtc: string;
  endUtc: string;
  timezone: string;
  owner?: string;
  notes?: string;
  children: Activity[];
}

export interface Stage {
  id: string;
  name: string;
  activities: Activity[];
}

export interface ProjectPlan {
  id: string;
  name: string;
  description: string;
  timezone: string;
  locale: SupportedLocale;
  stages: Stage[];
  createdAt: string;
  updatedAt: string;
}

export interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  message: string;
  createdAt: string;
  mode?: 'openai' | 'fallback';
}

export interface ChatPlanRequest {
  message: string;
  project: ProjectPlan;
}

export interface ChatPlanResponse {
  reply: string;
  project: ProjectPlan;
  mode: 'openai' | 'fallback';
}

