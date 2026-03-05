import type { SupportedLocale } from './types';

const dictionary = {
  'sv-SE': {
    appTitle: 'TP Next',
    appSubtitle: 'Internationell taktplanering med timupplösning och chat-to-plan',
    planView: 'Planeringsvy',
    dayScale: 'Dag',
    hourScale: 'Timme',
    timezone: 'Tidszon',
    locale: 'Språk',
    stages: 'Etapper',
    activities: 'Aktiviteter',
    chatTitle: 'Planeringschat',
    chatPlaceholder: 'Beskriv planen eller be om en ändring...',
    send: 'Skicka',
    loading: 'Bearbetar plan...',
    generatedWith: 'Källa',
    noActivities: 'Inga aktiviteter ännu',
    examples: 'Exempel',
    statusReady: 'Redo',
    statusSaved: 'Sparad lokalt',
  },
  'en-US': {
    appTitle: 'TP Next',
    appSubtitle: 'International takt planning with hourly resolution and chat-to-plan',
    planView: 'Planning view',
    dayScale: 'Day',
    hourScale: 'Hour',
    timezone: 'Timezone',
    locale: 'Language',
    stages: 'Stages',
    activities: 'Activities',
    chatTitle: 'Planning chat',
    chatPlaceholder: 'Describe the plan or request an update...',
    send: 'Send',
    loading: 'Updating plan...',
    generatedWith: 'Mode',
    noActivities: 'No activities yet',
    examples: 'Examples',
    statusReady: 'Ready',
    statusSaved: 'Saved locally',
  },
} as const;

export function t(locale: SupportedLocale, key: keyof (typeof dictionary)['sv-SE']) {
  return dictionary[locale][key];
}

export const localeOptions: SupportedLocale[] = ['sv-SE', 'en-US'];

