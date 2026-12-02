export interface RegionalSettings {
  countryCode: string;
  baseCurrency: string;
  locale: string;
  timezone: string;
  weekStartsOn?: number;
  fiscalYearStartMonth?: number;
  paperSize?: 'A4' | 'Letter';
  unitSystem?: 'metric' | 'imperial';
}
export const COUNTRY_PROFILES: Array<RegionalSettings & { name: string }> = [
  { countryCode: 'LK', name: 'Sri Lanka', baseCurrency: 'LKR', locale: 'en-LK', timezone: 'Asia/Colombo', weekStartsOn: 1, fiscalYearStartMonth: 1, paperSize: 'A4', unitSystem: 'metric' },
  { countryCode: 'GB', name: 'United Kingdom', baseCurrency: 'GBP', locale: 'en-GB', timezone: 'Europe/London', weekStartsOn: 1, fiscalYearStartMonth: 4, paperSize: 'A4', unitSystem: 'metric' },
  { countryCode: 'AU', name: 'Australia', baseCurrency: 'AUD', locale: 'en-AU', timezone: 'Australia/Sydney', weekStartsOn: 1, fiscalYearStartMonth: 7, paperSize: 'A4', unitSystem: 'metric' },
  { countryCode: 'AE', name: 'United Arab Emirates', baseCurrency: 'AED', locale: 'en-AE', timezone: 'Asia/Dubai', weekStartsOn: 1, fiscalYearStartMonth: 1, paperSize: 'A4', unitSystem: 'metric' },
  { countryCode: 'NZ', name: 'New Zealand', baseCurrency: 'NZD', locale: 'en-NZ', timezone: 'Pacific/Auckland', weekStartsOn: 1, fiscalYearStartMonth: 4, paperSize: 'A4', unitSystem: 'metric' },
  { countryCode: 'ZA', name: 'South Africa', baseCurrency: 'ZAR', locale: 'en-ZA', timezone: 'Africa/Johannesburg', weekStartsOn: 1, fiscalYearStartMonth: 3, paperSize: 'A4', unitSystem: 'metric' },
  { countryCode: 'US', name: 'United States', baseCurrency: 'USD', locale: 'en-US', timezone: 'America/New_York', weekStartsOn: 0, fiscalYearStartMonth: 1, paperSize: 'Letter', unitSystem: 'imperial' },
  { countryCode: 'CA', name: 'Canada', baseCurrency: 'CAD', locale: 'en-CA', timezone: 'America/Toronto', weekStartsOn: 0, fiscalYearStartMonth: 1, paperSize: 'Letter', unitSystem: 'metric' },
];
export const LEGACY_REGION: RegionalSettings = {
  countryCode: 'LK', baseCurrency: 'LKR', locale: 'en-LK', timezone: 'Asia/Colombo',
  weekStartsOn: 1, fiscalYearStartMonth: 1, paperSize: 'A4', unitSystem: 'metric',
};
export function resolveRegionalSettings(input?: Partial<RegionalSettings> | null): RegionalSettings {
  const defaults = COUNTRY_PROFILES.find((p) => p.countryCode === input?.countryCode) || LEGACY_REGION;
  return {
    countryCode: input?.countryCode || defaults.countryCode,
    baseCurrency: input?.baseCurrency || defaults.baseCurrency,
    weekStartsOn: input?.weekStartsOn ?? defaults.weekStartsOn ?? 1,
    fiscalYearStartMonth: input?.fiscalYearStartMonth ?? defaults.fiscalYearStartMonth ?? 1,
    paperSize: input?.paperSize || defaults.paperSize || 'A4',
    unitSystem: input?.unitSystem || defaults.unitSystem || 'metric',
    locale: input?.locale || defaults.locale,
    timezone: input?.timezone || defaults.timezone,
  };
}
export function formatRegionalMoney(value: number | string | null | undefined, currency = 'LKR', locale = 'en-US'): string {
  const number = Number(value);
  return new Intl.NumberFormat(locale, { style: 'currency', currency: currency.toUpperCase(), currencyDisplay: 'code' })
    .format(Number.isFinite(number) ? number : 0);
}
