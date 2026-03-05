import { DateTime, Interval } from 'luxon';

export const DEFAULT_START_HOUR = 7;
export const DEFAULT_WORKDAY_HOURS = 8;

function toIsoOrThrow(value: string | null, context: string) {
  if (!value) {
    throw new Error(`Unable to create ISO value for ${context}`);
  }
  return value;
}

export function getSafeTimezone(timezone?: string) {
  const zone = timezone?.trim() || 'Europe/Stockholm';
  return DateTime.now().setZone(zone).isValid ? zone : 'UTC';
}

export function parseLocalDateTime(input: string, timezone: string) {
  const zone = getSafeTimezone(timezone);
  const trimmed = input.trim();
  const normalized = trimmed.includes('T') ? trimmed : trimmed.replace(' ', 'T');
  const parsed = DateTime.fromISO(normalized, { zone });
  if (parsed.isValid) {
    return parsed;
  }

  const dateOnly = DateTime.fromISO(trimmed, { zone });
  if (dateOnly.isValid) {
    return dateOnly.set({ hour: DEFAULT_START_HOUR, minute: 0, second: 0, millisecond: 0 });
  }

  return null;
}

export function toUtcIso(localDateTime: string, timezone: string) {
  const parsed = parseLocalDateTime(localDateTime, timezone);
  if (!parsed) {
    throw new Error(`Invalid date/time "${localDateTime}" for timezone ${timezone}`);
  }
  return toIsoOrThrow(parsed.toUTC().toISO(), 'toUtcIso');
}

export function addWorkingHours(startUtc: string, hours: number, timezone: string) {
  const zone = getSafeTimezone(timezone);
  return toIsoOrThrow(
    DateTime.fromISO(startUtc, { zone: 'utc' })
      .setZone(zone)
      .plus({ hours })
      .toUTC()
      .toISO(),
    'addWorkingHours',
  );
}

export function formatInTimezone(isoUtc: string, timezone: string, locale: string, preset: 'compact' | 'long' = 'compact') {
  const dt = DateTime.fromISO(isoUtc, { zone: 'utc' }).setZone(getSafeTimezone(timezone)).setLocale(locale);
  return preset === 'compact'
    ? dt.toFormat('dd LLL HH:mm')
    : dt.toLocaleString(DateTime.DATETIME_FULL);
}

export function startOfNextWorkWeek(timezone: string) {
  const zone = getSafeTimezone(timezone);
  const now = DateTime.now().setZone(zone);
  const nextMonday = now.plus({ days: ((8 - now.weekday) % 7) || 7 }).startOf('day');
  return toIsoOrThrow(nextMonday.set({ hour: DEFAULT_START_HOUR }).toUTC().toISO(), 'startOfNextWorkWeek');
}

export function durationHours(startUtc: string, endUtc: string) {
  const interval = Interval.fromDateTimes(
    DateTime.fromISO(startUtc, { zone: 'utc' }),
    DateTime.fromISO(endUtc, { zone: 'utc' }),
  );
  return Math.round(interval.toDuration('hours').hours * 100) / 100;
}

export function startOfDayUtc(isoUtc: string, timezone: string) {
  return toIsoOrThrow(
    DateTime.fromISO(isoUtc, { zone: 'utc' }).setZone(getSafeTimezone(timezone)).startOf('day').toUTC().toISO(),
    'startOfDayUtc',
  );
}

export function enumerateSlots(startUtc: string, endUtc: string, scale: 'day' | 'hour', timezone: string) {
  const zone = getSafeTimezone(timezone);
  const start = DateTime.fromISO(startUtc, { zone: 'utc' }).setZone(zone);
  const end = DateTime.fromISO(endUtc, { zone: 'utc' }).setZone(zone);
  const pointer = scale === 'day' ? start.startOf('day') : start.startOf('hour');
  const slots: Array<{ key: string; label: string; startUtc: string; endUtc: string }> = [];

  while (pointer < end) {
    const slotStart = pointer.plus(scale === 'day' ? { days: slots.length } : { hours: slots.length });
    const slotEnd = slotStart.plus(scale === 'day' ? { days: 1 } : { hours: 1 });
    if (slotStart >= end) {
      break;
    }
    slots.push({
      key: toIsoOrThrow(slotStart.toUTC().toISO(), 'enumerateSlots.key'),
      label: scale === 'day' ? slotStart.toFormat('dd LLL') : slotStart.toFormat('dd LLL HH:mm'),
      startUtc: toIsoOrThrow(slotStart.toUTC().toISO(), 'enumerateSlots.startUtc'),
      endUtc: toIsoOrThrow(slotEnd.toUTC().toISO(), 'enumerateSlots.endUtc'),
    });
  }

  return slots;
}
