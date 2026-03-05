import { DateTime } from 'luxon';

import { flattenActivities, formatActivityWindow, projectBounds } from '../shared/planning';
import { t } from '../shared/i18n';
import type { ProjectPlan, SupportedLocale, TimelineScale } from '../shared/types';
import { enumerateSlots } from '../shared/time';

interface TimelineViewProps {
  locale: SupportedLocale;
  project: ProjectPlan;
  displayTimezone: string;
  scale: TimelineScale;
}

export function TimelineView({ locale, project, displayTimezone, scale }: TimelineViewProps) {
  const rows = flattenActivities(project);
  const bounds = projectBounds(project);
  const slots = enumerateSlots(bounds.startUtc, bounds.endUtc, scale, displayTimezone);
  const totalColumns = Math.max(slots.length, 1);

  return (
    <section className="panel timeline-panel">
      <div className="panel-heading">
        <p className="eyebrow">{t(locale, 'planView')}</p>
        <h2>{project.name}</h2>
      </div>

      {rows.length === 0 ? (
        <div className="empty-state">{t(locale, 'noActivities')}</div>
      ) : (
        <div className="timeline-shell">
          <div className="timeline-header" style={{ gridTemplateColumns: `280px repeat(${totalColumns}, minmax(88px, 1fr))` }}>
            <div className="timeline-corner">{t(locale, 'activities')}</div>
            {slots.map((slot) => (
              <div key={slot.key} className="timeline-slot">
                {slot.label}
              </div>
            ))}
          </div>

          <div className="timeline-body">
            {rows.map(({ stage, activity, depth }) => {
              const startIndex = indexFor(activity.startUtc, slots);
              const endIndex = Math.max(startIndex + 1, indexFor(activity.endUtc, slots));
              const width = Math.max(endIndex - startIndex, 1);

              return (
                <div
                  key={activity.id}
                  className="timeline-row"
                  style={{ gridTemplateColumns: `280px repeat(${totalColumns}, minmax(88px, 1fr))` }}
                >
                  <div className="timeline-label" style={{ paddingLeft: `${20 + depth * 20}px` }}>
                    <strong>{activity.name}</strong>
                    <span>{stage.name}</span>
                    <small>{formatActivityWindow(activity, displayTimezone, locale)}</small>
                  </div>
                  <div
                    className="timeline-bar"
                    style={{
                      gridColumn: `${startIndex + 2} / span ${width}`,
                    }}
                    title={DateTime.fromISO(activity.startUtc, { zone: 'utc' }).setZone(displayTimezone).toFormat('ff')}
                  >
                    <span>{activity.timezone}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

function indexFor(isoUtc: string, slots: Array<{ startUtc: string; endUtc: string }>) {
  const index = slots.findIndex((slot) => isoUtc >= slot.startUtc && isoUtc < slot.endUtc);
  return index >= 0 ? index : slots.length - 1;
}

