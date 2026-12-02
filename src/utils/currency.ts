type MoneyAmount = number | string | null | undefined;
import { getClientRegion, getCurrencyCode } from './regionalRuntime';

export const formatMoneyAmount = (amount: MoneyAmount, decimals = 2): string => {
  const value = Number(amount);
  return (Number.isFinite(value) ? value : 0).toLocaleString(getClientRegion().locale, {
    useGrouping: true,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

export const formatCurrency = (
  amount: MoneyAmount,
  options?: { decimals?: number; currency?: string },
): string => {
  const value = Number(amount);
  const sign = Number.isFinite(value) && value < 0 ? '-' : '';
  return `${sign}${options?.currency || getCurrencyCode()} ${formatMoneyAmount(Math.abs(value), options?.decimals)}`;
};

export const formatLargeCurrency = formatCurrency;

export const formatChartCurrency = (value: MoneyAmount): string =>
  formatCurrency(value, { decimals: 0 });
