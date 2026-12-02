import { getClientRegion } from './regionalRuntime';
/**
 * Utility functions for date and time formatting.
 *
 * All display + "today" helpers are pinned to Asia/Colombo (Sri Lanka, UTC+05:30)
 * so output is consistent regardless of the viewer's browser timezone.
 */

export const SL_TIMEZONE = 'Asia/Colombo';

/**
 * Formats a date string or Date object to display both date and time (Sri Lanka time).
 */
export const formatDateTime = (date: string | Date): string => {
  if (!date || (typeof date === 'string' && date.trim() === '')) {
    return '';
  }
  if(typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date))return formatDate(date);
  const d = new Date(date);
  return d.toLocaleString(getClientRegion().locale, {
    timeZone: getClientRegion().timezone,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

/**
 * Formats a date string or Date object to display only date (Sri Lanka time).
 */
export const formatDate = (date: string | Date): string => {
  const d = new Date(date);
  return d.toLocaleDateString(getClientRegion().locale, {
    timeZone: typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)?'UTC':getClientRegion().timezone,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

/**
 * Today's date as YYYY-MM-DD in Sri Lanka time. Use for date-input defaults,
 * export filenames and "today" filters instead of `new Date().toISOString().slice(0,10)`
 * (which returns the UTC calendar day and is a day behind late at night in Sri Lanka).
 */
export const todayColombo = (): string =>
  new Date().toLocaleDateString('en-CA', { timeZone: getClientRegion().timezone });

/** Calendar day (YYYY-MM-DD) in Sri Lanka time for any date. */
export const toColomboDateString = (date: string | Date): string =>
  new Date(date).toLocaleDateString('en-CA', { timeZone: getClientRegion().timezone });

const noonColombo = (dayStr: string) => new Date(`${dayStr}T12:00:00Z`);

export const shiftColomboDay = (dayStr: string, deltaDays: number): string =>
  new Date(noonColombo(dayStr).getTime() + deltaDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** Monday of the Sri Lanka calendar week containing dayStr (ISO week). */
export const startOfWeekColombo = (dayStr: string = todayColombo()): string => {
  const noon = noonColombo(dayStr);
  const daysFromMonday = (noon.getUTCDay()-(getClientRegion().weekStartsOn??1)+7)%7;
  return new Date(noon.getTime() - daysFromMonday * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
};

export const startOfMonthColombo = (dayStr: string = todayColombo()): string =>
  `${dayStr.slice(0, 7)}-01`;

export const startOfYearColombo = (dayStr: string = todayColombo()): string =>
  `${dayStr.slice(0, 4)}-01-01`;

export type CalendarPeriod = 'today' | 'yesterday' | 'week' | 'month' | 'year';

/** Inclusive YYYY-MM-DD range in Sri Lanka time. Week = Mon→today, month = 1st→today. */
export function colomboPeriodRange(period: CalendarPeriod): { startDate: string; endDate: string } {
  const today = todayColombo();
  switch (period) {
    case 'today':
      return { startDate: today, endDate: today };
    case 'yesterday': {
      const yesterday = shiftColomboDay(today, -1);
      return { startDate: yesterday, endDate: yesterday };
    }
    case 'week':
      return { startDate: startOfWeekColombo(today), endDate: today };
    case 'month':
      return { startDate: startOfMonthColombo(today), endDate: today };
    case 'year':
      return { startDate: startOfYearColombo(today), endDate: today };
    default:
      return { startDate: startOfMonthColombo(today), endDate: today };
  }
}
