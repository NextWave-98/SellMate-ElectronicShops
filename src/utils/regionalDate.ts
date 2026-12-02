import { TZDate } from '@date-fns/tz';
export function localDateTimeInTimezone(text: string, timezone: string): Date {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(text);
  if (!match) throw new RangeError('Use a local date and time');
  dayBoundsInTimezone(match[1], timezone);
  const [year, month, day] = match[1].split('-').map(Number);
  const hour = Number(match[2]), minute = Number(match[3]), second = Number(match[4] || 0);
  if (hour > 23 || minute > 59 || second > 59) throw new RangeError('Invalid local time');
  const date = new TZDate(year, month - 1, day, hour, minute, second, timezone);
  if (date.getHours() !== hour || date.getMinutes() !== minute) throw new RangeError('This local time does not exist because the clocks change');
  return new Date(date.getTime());
}

/** Preserve date-only values as calendar dates, never browser-local timestamps. */
export function calendarDateInTimezone(date: Date, timezone: string): string {
  return date.toLocaleDateString('en-CA', { timeZone: timezone });
}
export function dayBoundsInTimezone(day: string, timezone: string): { start: Date; endExclusive: Date } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new RangeError('Use a YYYY-MM-DD date');
  const [year, month, date] = day.split('-').map(Number);
  const check = new Date(0); check.setUTCFullYear(year, month - 1, date);
  if (check.toISOString().slice(0, 10) !== day) throw new RangeError('Invalid calendar date');
  new Intl.DateTimeFormat('en', { timeZone: timezone });
  return { start: new Date(new TZDate(year, month - 1, date, 0, 0, 0, 0, timezone).getTime()),
    endExclusive: new Date(new TZDate(year, month - 1, date + 1, 0, 0, 0, 0, timezone).getTime()) };
}
