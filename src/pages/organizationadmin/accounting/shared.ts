const getClientRegion = () => ({ timezone: 'Asia/Colombo' });
const getCurrencyCode = () => 'LKR';
/** Shared bits for the Accounting sub-pages. */
import type { LedgerAccount } from '@/types/accounting.types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const money = (n: any) => `${getCurrencyCode()} ${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const accountingDate = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: getClientRegion().timezone });
export const todayISO = () => accountingDate(new Date());
export const monthStart = () => `${todayISO().slice(0, 7)}-01`;

export type { LedgerAccount, AccountingMethod, AccountingLocation } from '@/types/accounting.types';
export const selectStyle = 'h-9 w-full rounded-md border border-input bg-background px-2 text-sm';
export const accountKind = (account: LedgerAccount) => account.accountKind ?? (
  account.type === 'ASSET' && (account.systemKey === 'CASH' || account.code === '1000') ? 'CASH' :
    account.type === 'ASSET' && (account.systemKey === 'BANK' || account.code === '1010') ? 'BANK' : null
);
export const isMoneyAccount = (account: LedgerAccount) => account.isActive && ['CASH', 'BANK'].includes(accountKind(account) ?? '');
