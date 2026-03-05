import { createEmptyProject, normalizeProject } from '../shared/planning';
import { projectPlanSchema } from '../shared/schema';
import type { ChatTurn, ProjectPlan, SupportedLocale, TimelineScale } from '../shared/types';

const STORAGE_KEY = 'tp-next-project';
const CHAT_KEY = 'tp-next-chat';
const SETTINGS_KEY = 'tp-next-settings';

export interface StoredSettings {
  locale: SupportedLocale;
  displayTimezone: string;
  scale: TimelineScale;
}

export function loadProject() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return createEmptyProject();
  }

  try {
    return normalizeProject(projectPlanSchema.parse(JSON.parse(raw)));
  } catch {
    return createEmptyProject();
  }
}

export function saveProject(project: ProjectPlan) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
}

export function loadChatTurns() {
  const raw = localStorage.getItem(CHAT_KEY);
  if (!raw) {
    return [] as ChatTurn[];
  }

  try {
    return JSON.parse(raw) as ChatTurn[];
  } catch {
    return [];
  }
}

export function saveChatTurns(turns: ChatTurn[]) {
  localStorage.setItem(CHAT_KEY, JSON.stringify(turns));
}

export function loadSettings(defaultTimezone: string): StoredSettings {
  const raw = localStorage.getItem(SETTINGS_KEY);
  if (!raw) {
    return {
      locale: 'sv-SE',
      displayTimezone: defaultTimezone,
      scale: 'day',
    };
  }

  try {
    return JSON.parse(raw) as StoredSettings;
  } catch {
    return {
      locale: 'sv-SE',
      displayTimezone: defaultTimezone,
      scale: 'day',
    };
  }
}

export function saveSettings(settings: StoredSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

