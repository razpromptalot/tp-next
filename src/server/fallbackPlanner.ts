import { DateTime } from 'luxon';

import { createActivity, createEmptyProject, createStage, findActivity, fuzzyMatchActivityName, replaceActivity, totalDuration, withUpdatedProject } from '../shared/planning';
import type { Activity, ChatPlanResponse, ProjectPlan, Stage, SupportedLocale } from '../shared/types';
import { DEFAULT_START_HOUR, DEFAULT_WORKDAY_HOURS, addWorkingHours, getSafeTimezone, parseLocalDateTime, startOfNextWorkWeek } from '../shared/time';

const STAGE_PRESETS = {
  sv: [
    {
      name: 'Etablering',
      activities: ['Etablering arbetsplats', 'Säkerhetsgenomgång', 'Materiallogistik'],
    },
    {
      name: 'Produktion',
      activities: ['Stomme och väggar', 'MEP-samordning', 'Ytskikt och färdigställande'],
    },
    {
      name: 'Överlämning',
      activities: ['Kontroller', 'Funktionsprovning', 'Slutstädning'],
    },
  ],
  en: [
    {
      name: 'Mobilization',
      activities: ['Site setup', 'Safety briefing', 'Material logistics'],
    },
    {
      name: 'Production',
      activities: ['Structure and walls', 'MEP coordination', 'Finishes and punch items'],
    },
    {
      name: 'Handover',
      activities: ['Quality checks', 'Commissioning', 'Handover prep'],
    },
  ],
} as const;

const CITY_TIMEZONES: Record<string, string> = {
  stockholm: 'Europe/Stockholm',
  london: 'Europe/London',
  dubai: 'Asia/Dubai',
  singapore: 'Asia/Singapore',
  'new york': 'America/New_York',
  tokyo: 'Asia/Tokyo',
};

export function runFallbackPlanner(message: string, project: ProjectPlan): ChatPlanResponse {
  const locale = detectLocale(message, project.locale);
  const lowered = message.toLowerCase();

  if (lowered.includes('flytta') || lowered.includes('move')) {
    return moveActivity(message, project, locale);
  }

  if (lowered.includes('bryt ner') || lowered.includes('break down')) {
    return breakDownActivity(message, project, locale);
  }

  if (project.stages.length === 0 || lowered.includes('skapa') || lowered.includes('create')) {
    return createProjectPlan(message, project, locale);
  }

  return {
    reply: locale === 'sv-SE'
      ? 'Jag uppdaterade inte planen eftersom instruktionen var otydlig. Be mig skapa en plan, bryta ner en aktivitet eller flytta en aktivitet över tidszoner.'
      : 'I did not update the plan because the instruction was ambiguous. Ask me to create a plan, break down an activity, or move an activity across timezones.',
    project,
    mode: 'fallback',
  };
}

function createProjectPlan(message: string, existing: ProjectPlan, locale: SupportedLocale): ChatPlanResponse {
  const timezone = extractTimezone(message) ?? existing.timezone;
  const weeks = extractNumber(message, /(\d+)[ -]?(veckor|vecka|weeks|week)/i) ?? 2;
  const startUtc = startOfNextWorkWeek(timezone);
  const hoursPerStage = Math.max(weeks * DEFAULT_WORKDAY_HOURS * 2, DEFAULT_WORKDAY_HOURS * 3);
  const preset = locale === 'sv-SE' ? STAGE_PRESETS.sv : STAGE_PRESETS.en;
  const baseName = extractProjectName(message, locale);

  let cursor = startUtc;
  const stages = preset.map((stagePreset) => {
    const activities = stagePreset.activities.map((name, index) => {
      const duration = Math.max(8, Math.round(hoursPerStage / stagePreset.activities.length) + index * 2);
      const activity = createActivity({
        name,
        startUtc: cursor,
        durationHours: duration,
        timezone,
      });
      cursor = addWorkingHours(activity.endUtc, 2, timezone);
      return activity;
    });
    return createStage(stagePreset.name, activities);
  });

  const project = createEmptyProject({
    ...existing,
    name: baseName,
    description: locale === 'sv-SE'
      ? `Genererad ${weeks}-veckorsplan med timupplösning`
      : `Generated ${weeks}-week plan with hourly granularity`,
    timezone,
    locale,
    stages,
  });

  return {
    reply: locale === 'sv-SE'
      ? `Jag skapade en ny ${weeks}-veckorsplan för ${project.name} i ${timezone}. Planen innehåller ${project.stages.length} etapper och alla aktiviteter har exakta start- och sluttider i timmar.`
      : `I created a new ${weeks}-week plan for ${project.name} in ${timezone}. The plan includes ${project.stages.length} stages and every activity has explicit hourly start and end times.`,
    project,
    mode: 'fallback',
  };
}

function breakDownActivity(message: string, project: ProjectPlan, locale: SupportedLocale): ChatPlanResponse {
  const target = extractActivityName(message);
  if (!target) {
    return {
      reply: locale === 'sv-SE'
        ? 'Jag hittade inget aktivitetsnamn att bryta ner. Skriv till exempel "Bryt ner aktivitet MEP-samordning till timnivå".'
        : 'I could not find an activity name to break down. For example: "Break down activity MEP coordination to hourly detail."',
      project,
      mode: 'fallback',
    };
  }

  const match = findActivity(project, (activity) => fuzzyMatchActivityName(activity, target));
  if (!match) {
    return {
      reply: locale === 'sv-SE'
        ? `Jag hittade ingen aktivitet som matchar "${target}".`
        : `I could not find an activity matching "${target}".`,
      project,
      mode: 'fallback',
    };
  }

  const breakdown = createHourlyBreakdown(match.activity, locale);
  const next = withUpdatedProject(project, (draft) => {
    const stage = draft.stages.find((item) => item.id === match.stage.id) as Stage;
    replaceActivity(stage, match.activity.id, breakdown);
    return draft;
  });

  return {
    reply: locale === 'sv-SE'
      ? `Jag bröt ner ${match.activity.name} till ${breakdown.children.length} tidsatta delmoment på timnivå.`
      : `I broke down ${match.activity.name} into ${breakdown.children.length} scheduled hourly sub-activities.`,
    project: next,
    mode: 'fallback',
  };
}

function moveActivity(message: string, project: ProjectPlan, locale: SupportedLocale): ChatPlanResponse {
  const target = extractActivityName(message);
  const timezone = extractTimezone(message) ?? project.timezone;
  const localDateTime = extractDateTime(message);

  if (!target || !localDateTime) {
    return {
      reply: locale === 'sv-SE'
        ? 'Jag behöver både aktivitetsnamn och nytt datum/tid, till exempel "Flytta aktivitet MEP-samordning till 2026-03-18 08:00 i America/New_York".'
        : 'I need both an activity name and a new date/time, for example "Move activity MEP coordination to 2026-03-18 08:00 in America/New_York".',
      project,
      mode: 'fallback',
    };
  }

  const match = findActivity(project, (activity) => fuzzyMatchActivityName(activity, target));
  if (!match) {
    return {
      reply: locale === 'sv-SE'
        ? `Jag hittade ingen aktivitet som matchar "${target}".`
        : `I could not find an activity matching "${target}".`,
      project,
      mode: 'fallback',
    };
  }

  const parsed = parseLocalDateTime(localDateTime, timezone);
  if (!parsed) {
    return {
      reply: locale === 'sv-SE' ? 'Datum/tid kunde inte tolkas.' : 'The date/time could not be parsed.',
      project,
      mode: 'fallback',
    };
  }

  const duration = totalDuration(match.activity);
  const nextActivity: Activity = {
    ...match.activity,
    startUtc: parsed.toUTC().toISO() ?? match.activity.startUtc,
    endUtc: parsed.plus({ hours: duration }).toUTC().toISO() ?? match.activity.endUtc,
    timezone: getSafeTimezone(timezone),
  };

  const next = withUpdatedProject(project, (draft) => {
    const stage = draft.stages.find((item) => item.id === match.stage.id) as Stage;
    replaceActivity(stage, match.activity.id, nextActivity);
    draft.timezone = getSafeTimezone(timezone);
    return draft;
  });

  return {
    reply: locale === 'sv-SE'
      ? `Jag flyttade ${match.activity.name} till ${parsed.toFormat('yyyy-LL-dd HH:mm')} i ${timezone}.`
      : `I moved ${match.activity.name} to ${parsed.toFormat('yyyy-LL-dd HH:mm')} in ${timezone}.`,
    project: next,
    mode: 'fallback',
  };
}

function createHourlyBreakdown(activity: Activity, locale: SupportedLocale) {
  const duration = Math.max(totalDuration(activity), 4);
  const timezone = activity.timezone;
  const start = DateTime.fromISO(activity.startUtc, { zone: 'utc' }).setZone(timezone);

  const segments = duration <= 8
    ? [1, 2, Math.max(1, duration - 4), 1]
    : [2, 2, Math.max(2, Math.round(duration / 3)), Math.max(2, Math.round(duration / 3)), Math.max(2, duration - 6 - Math.round(duration / 3) * 2)];
  const labelsSv = ['Förbered', 'Mät in', 'Utförande', 'Kontroll', 'Överlämning'];
  const labelsEn = ['Prep', 'Set out', 'Execution', 'Quality check', 'Handover'];
  const labels = locale === 'sv-SE' ? labelsSv : labelsEn;

  let cursor = start;
  const children = segments
    .filter((segment) => segment > 0)
    .map((segment, index) => {
      const child = createActivity({
        name: `${activity.name} · ${labels[index] ?? labels.at(-1)}`,
        startUtc: cursor.toUTC().toISO() ?? activity.startUtc,
        durationHours: segment,
        timezone,
      });
      cursor = cursor.plus({ hours: segment });
      return child;
    });

  return {
    ...activity,
    children,
  };
}

function detectLocale(message: string, fallback: SupportedLocale): SupportedLocale {
  return /\b(skapa|flytta|bryt|vecka|timnivå|etapp)\b/i.test(message) ? 'sv-SE' : fallback;
}

function extractTimezone(message: string) {
  const iana = message.match(/([A-Za-z_]+\/[A-Za-z_]+(?:_[A-Za-z_]+)?)/);
  if (iana) {
    return getSafeTimezone(iana[1]);
  }

  const lowered = message.toLowerCase();
  for (const [city, timezone] of Object.entries(CITY_TIMEZONES)) {
    if (lowered.includes(city)) {
      return timezone;
    }
  }

  return null;
}

function extractNumber(message: string, pattern: RegExp) {
  const match = message.match(pattern);
  return match ? Number.parseInt(match[1], 10) : null;
}

function extractProjectName(message: string, locale: SupportedLocale) {
  const match = message.match(/(?:för|for)\s+([^,.]+)/i);
  if (match) {
    return match[1].trim();
  }
  return locale === 'sv-SE' ? 'Internationellt byggprojekt' : 'International construction program';
}

function extractActivityName(message: string) {
  const quoted = message.match(/["“](.+?)["”]/);
  if (quoted) {
    return quoted[1];
  }
  const named = message.match(/(?:aktivitet|activity)\s+([^,.]+?)(?:\s+(?:till|to|i|in)\s+\d{4}-\d{2}-\d{2}|$)/i);
  return named?.[1]?.trim() ?? null;
}

function extractDateTime(message: string) {
  const match = message.match(/(\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2})?)/);
  if (!match) {
    return null;
  }
  if (match[1].length === 10) {
    return `${match[1]} ${DEFAULT_START_HOUR.toString().padStart(2, '0')}:00`;
  }
  return match[1];
}
