import type { ProjectPlan, SupportedLocale, TimelineScale } from '../shared/types';
import { t } from '../shared/i18n';

interface ProjectSidebarProps {
  locale: SupportedLocale;
  project: ProjectPlan;
  displayTimezone: string;
  scale: TimelineScale;
  onTimezoneChange: (timezone: string) => void;
  onLocaleChange: (locale: SupportedLocale) => void;
  onScaleChange: (scale: TimelineScale) => void;
}

const TIMEZONES = ['Europe/Stockholm', 'Europe/London', 'America/New_York', 'Asia/Dubai', 'Asia/Singapore'];

export function ProjectSidebar(props: ProjectSidebarProps) {
  const { locale, project, displayTimezone, scale, onTimezoneChange, onLocaleChange, onScaleChange } = props;

  return (
    <aside className="panel sidebar">
      <div className="panel-heading">
        <p className="eyebrow">{t(locale, 'stages')}</p>
        <h1>{project.name}</h1>
        <p className="panel-copy">{project.description}</p>
      </div>

      <div className="stack">
        <label className="field">
          <span>{t(locale, 'timezone')}</span>
          <select value={displayTimezone} onChange={(event) => onTimezoneChange(event.target.value)}>
            {TIMEZONES.map((timezone) => (
              <option key={timezone} value={timezone}>
                {timezone}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>{t(locale, 'locale')}</span>
          <select value={locale} onChange={(event) => onLocaleChange(event.target.value as SupportedLocale)}>
            <option value="sv-SE">Svenska</option>
            <option value="en-US">English</option>
          </select>
        </label>

        <div className="segmented">
          <button className={scale === 'day' ? 'is-active' : ''} onClick={() => onScaleChange('day')} type="button">
            {t(locale, 'dayScale')}
          </button>
          <button className={scale === 'hour' ? 'is-active' : ''} onClick={() => onScaleChange('hour')} type="button">
            {t(locale, 'hourScale')}
          </button>
        </div>
      </div>

      <div className="stage-list">
        {project.stages.map((stage) => (
          <section key={stage.id} className="stage-card">
            <header>
              <h2>{stage.name}</h2>
              <span>{stage.activities.length}</span>
            </header>
            <ul>
              {stage.activities.map((activity) => (
                <li key={activity.id}>{activity.name}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </aside>
  );
}

