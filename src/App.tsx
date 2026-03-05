import { useEffect, useMemo, useState } from 'react';

import { ChatPanel } from './components/ChatPanel';
import { ProjectSidebar } from './components/ProjectSidebar';
import { TimelineView } from './components/TimelineView';
import { sendChatPlan } from './lib/api';
import { loadChatTurns, loadProject, loadSettings, saveChatTurns, saveProject, saveSettings } from './lib/storage';
import { t } from './shared/i18n';
import { createEmptyProject } from './shared/planning';
import type { ChatTurn, SupportedLocale, TimelineScale } from './shared/types';

export default function App() {
  const [project, setProject] = useState(() => (typeof window === 'undefined' ? createEmptyProject() : loadProject()));
  const [turns, setTurns] = useState<ChatTurn[]>(() => (typeof window === 'undefined' ? [] : loadChatTurns()));
  const [settings, setSettings] = useState(() => (
    typeof window === 'undefined'
      ? { locale: 'sv-SE' as SupportedLocale, displayTimezone: 'Europe/Stockholm', scale: 'day' as TimelineScale }
      : loadSettings(project.timezone)
  ));
  const [isLoading, setIsLoading] = useState(false);
  const [statusText, setStatusText] = useState<string>(t(settings.locale, 'statusReady'));

  useEffect(() => {
    saveProject(project);
  }, [project]);

  useEffect(() => {
    saveChatTurns(turns);
  }, [turns]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const locale = settings.locale;
  const summary = useMemo(
    () => `${project.stages.length} ${t(locale, 'stages').toLowerCase()} · ${project.stages.flatMap((stage) => stage.activities).length} ${t(locale, 'activities').toLowerCase()}`,
    [locale, project],
  );

  async function handleSend(message: string) {
    const nextTurn: ChatTurn = {
      id: crypto.randomUUID(),
      role: 'user',
      message,
      createdAt: new Date().toISOString(),
    };

    setTurns((current) => [...current, nextTurn]);
    setIsLoading(true);
    setStatusText(t(locale, 'loading'));

    try {
      const response = await sendChatPlan({ message, project });
      setProject(response.project);
      setSettings((current) => ({
        ...current,
        displayTimezone: response.project.timezone,
        locale: response.project.locale,
      }));
      setTurns((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          message: response.reply,
          createdAt: new Date().toISOString(),
          mode: response.mode,
        },
      ]);
      setStatusText(`${summary} · ${response.mode}`);
    } catch (error) {
      setTurns((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          message: error instanceof Error ? error.message : 'Unknown error',
          createdAt: new Date().toISOString(),
          mode: 'fallback',
        },
      ]);
      setStatusText(error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">{t(locale, 'appTitle')}</p>
          <h1>{t(locale, 'appSubtitle')}</h1>
        </div>
        <div className="status-card">
          <span>{statusText}</span>
          <strong>{summary}</strong>
        </div>
      </header>

      <main className="layout">
        <ProjectSidebar
          locale={locale}
          project={project}
          displayTimezone={settings.displayTimezone}
          scale={settings.scale}
          onTimezoneChange={(displayTimezone) => setSettings((current) => ({ ...current, displayTimezone }))}
          onLocaleChange={(nextLocale) => setSettings((current) => ({ ...current, locale: nextLocale }))}
          onScaleChange={(scale) => setSettings((current) => ({ ...current, scale }))}
        />
        <TimelineView
          locale={locale}
          project={project}
          displayTimezone={settings.displayTimezone}
          scale={settings.scale}
        />
        <ChatPanel
          locale={locale}
          turns={turns}
          isLoading={isLoading}
          statusText={statusText}
          onSend={handleSend}
        />
      </main>
    </div>
  );
}
