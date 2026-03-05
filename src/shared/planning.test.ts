import { describe, expect, it } from 'vitest';

import { createActivity, createEmptyProject, createStage, flattenActivities, projectBounds } from './planning';

describe('planning helpers', () => {
  it('flattens nested activities', () => {
    const project = createEmptyProject({
      stages: [
        createStage('Stage A', [
          {
            ...createActivity({
              name: 'Parent',
              startUtc: '2026-03-16T07:00:00.000Z',
              durationHours: 8,
              timezone: 'Europe/Stockholm',
            }),
            children: [
              createActivity({
                name: 'Child',
                startUtc: '2026-03-16T09:00:00.000Z',
                durationHours: 2,
                timezone: 'Europe/Stockholm',
              }),
            ],
          },
        ]),
      ],
    });

    expect(flattenActivities(project)).toHaveLength(2);
  });

  it('computes project bounds', () => {
    const project = createEmptyProject({
      timezone: 'Europe/Stockholm',
      stages: [
        createStage('Stage A', [
          createActivity({
            name: 'Task',
            startUtc: '2026-03-16T07:00:00.000Z',
            durationHours: 8,
            timezone: 'Europe/Stockholm',
          }),
        ]),
      ],
    });

    const bounds = projectBounds(project);
    expect(bounds.startUtc).toBe('2026-03-15T23:00:00.000Z');
    expect(bounds.endUtc).toBe('2026-03-16T23:00:00.000Z');
  });
});
