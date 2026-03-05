import { describe, expect, it } from 'vitest';

import { durationHours, toUtcIso } from './time';

describe('time helpers', () => {
  it('converts Stockholm local time to UTC', () => {
    expect(toUtcIso('2026-03-16 08:00', 'Europe/Stockholm')).toBe('2026-03-16T07:00:00.000Z');
  });

  it('keeps hourly duration precise', () => {
    expect(durationHours('2026-03-16T07:00:00.000Z', '2026-03-16T15:00:00.000Z')).toBe(8);
  });
});

