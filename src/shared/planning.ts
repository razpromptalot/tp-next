import { DateTime } from 'luxon';

import type { Activity, ProjectPlan, Stage } from './types';
import { projectPlanSchema } from './schema';
import { DEFAULT_WORKDAY_HOURS, addWorkingHours, durationHours, formatInTimezone, getSafeTimezone, startOfNextWorkWeek, startOfDayUtc } from './time';

export function makeId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function createEmptyProject(overrides: Partial<ProjectPlan> = {}): ProjectPlan {
  const timezone = getSafeTimezone(overrides.timezone);
  const now = DateTime.utc().toISO() ?? new Date().toISOString();
  return {
    id: overrides.id ?? makeId('project'),
    name: overrides.name ?? 'Global Build Program',
    description: overrides.description ?? 'Created in TP Next',
    timezone,
    locale: overrides.locale ?? 'sv-SE',
    stages: overrides.stages ?? [],
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  };
}

export function createActivity(input: {
  name: string;
  startUtc: string;
  durationHours: number;
  timezone: string;
  owner?: string;
  notes?: string;
  children?: Activity[];
}): Activity {
  const endUtc = addWorkingHours(input.startUtc, input.durationHours, input.timezone);
  return {
    id: makeId('activity'),
    name: input.name,
    startUtc: input.startUtc,
    endUtc,
    timezone: getSafeTimezone(input.timezone),
    owner: input.owner,
    notes: input.notes,
    children: input.children ?? [],
  };
}

export function createStage(name: string, activities: Activity[] = []): Stage {
  return {
    id: makeId('stage'),
    name,
    activities,
  };
}

export function flattenActivities(project: ProjectPlan) {
  const rows: Array<{ stage: Stage; activity: Activity; depth: number; path: string[] }> = [];

  for (const stage of project.stages) {
    for (const activity of stage.activities) {
      visitActivity(stage, activity, 0, []);
    }
  }

  return rows;

  function visitActivity(stage: Stage, activity: Activity, depth: number, path: string[]) {
    const nextPath = [...path, activity.name];
    rows.push({ stage, activity, depth, path: nextPath });
    for (const child of activity.children) {
      visitActivity(stage, child, depth + 1, nextPath);
    }
  }
}

export function projectBounds(project: ProjectPlan) {
  const activities = flattenActivities(project).map((entry) => entry.activity);
  if (activities.length === 0) {
    const anchor = startOfNextWorkWeek(project.timezone);
    return {
      startUtc: anchor,
      endUtc: addWorkingHours(anchor, DEFAULT_WORKDAY_HOURS * 5, project.timezone),
    };
  }

  const sortedStarts = [...activities].sort((a, b) => a.startUtc.localeCompare(b.startUtc));
  const sortedEnds = [...activities].sort((a, b) => a.endUtc.localeCompare(b.endUtc));
  return {
    startUtc: startOfDayUtc(sortedStarts[0].startUtc, project.timezone),
    endUtc: addWorkingHours(sortedEnds.at(-1)?.endUtc ?? sortedStarts[0].endUtc, DEFAULT_WORKDAY_HOURS, project.timezone),
  };
}

export function formatActivityWindow(activity: Activity, timezone: string, locale: string) {
  return `${formatInTimezone(activity.startUtc, timezone, locale)} - ${formatInTimezone(activity.endUtc, timezone, locale)}`;
}

export function normalizeProject(project: ProjectPlan) {
  const parsed = projectPlanSchema.parse(project);
  return {
    ...parsed,
    timezone: getSafeTimezone(parsed.timezone),
    updatedAt: DateTime.utc().toISO() ?? new Date().toISOString(),
  };
}

export function withUpdatedProject(project: ProjectPlan, updater: (draft: ProjectPlan) => ProjectPlan) {
  return normalizeProject(
    updater({
      ...project,
      stages: project.stages.map((stage) => ({
        ...stage,
        activities: stage.activities.map(cloneActivity),
      })),
    }),
  );
}

export function cloneActivity(activity: Activity): Activity {
  return {
    ...activity,
    children: activity.children.map(cloneActivity),
  };
}

export function findActivity(project: ProjectPlan, matcher: (activity: Activity) => boolean) {
  for (const stage of project.stages) {
    for (const activity of stage.activities) {
      const match = scan(stage, activity);
      if (match) {
        return match;
      }
    }
  }
  return null;

  function scan(stage: Stage, activity: Activity): { stage: Stage; activity: Activity } | null {
    if (matcher(activity)) {
      return { stage, activity };
    }
    for (const child of activity.children) {
      const match = scan(stage, child);
      if (match) {
        return match;
      }
    }
    return null;
  }
}

export function replaceActivity(stage: Stage, activityId: string, nextActivity: Activity) {
  stage.activities = stage.activities.map((activity) => replaceNode(activity, activityId, nextActivity));
}

function replaceNode(activity: Activity, activityId: string, nextActivity: Activity): Activity {
  if (activity.id === activityId) {
    return nextActivity;
  }
  return {
    ...activity,
    children: activity.children.map((child) => replaceNode(child, activityId, nextActivity)),
  };
}

export function fuzzyMatchActivityName(activity: Activity, target: string) {
  return activity.name.toLowerCase().includes(target.toLowerCase());
}

export function totalDuration(activity: Activity) {
  return durationHours(activity.startUtc, activity.endUtc);
}
