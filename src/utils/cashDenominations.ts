import { getCurrencyCode } from './regionalRuntime';
export const CASH_DENOMINATIONS_BY_CURRENCY: Record<string, readonly number[]> = {
  LKR: [1, 2, 5, 10, 20, 50, 100, 500, 1000, 2000, 5000],
  GBP: [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50],
  AUD: [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
  USD: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 50, 100],
  EUR: [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200],
  CAD: [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 50, 100],
  NZD: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
  AED: [0.25, 0.5, 1, 5, 10, 20, 50, 100, 200, 500, 1000],
  ZAR: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200],
};
export const CASH_DENOMINATIONS = [1, 2, 5, 10, 20, 50, 100, 500, 1000, 2000, 5000] as const;

export const currentCashDenominations = () => CASH_DENOMINATIONS_BY_CURRENCY[getCurrencyCode()] || [];
