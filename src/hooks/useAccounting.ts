/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useMemo } from 'react';
import useFetch from './useFetch';
import type { DateBasis } from '@/types/reports.types';
import type { AccountingConfiguration, AccountingMappingResult, AccountingMethod, AccountingSourceTransaction, LedgerAccount, QuickEntryResult } from '@/types/accounting.types';

export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE';
export const ACCOUNT_TYPES: AccountType[] = ['ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE'];

const toParams = (filters?: Record<string, any>) => {
  const params = new URLSearchParams();
  if (filters) {
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params.append(k, String(v));
    });
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
};

export const useAccounting = () => {
  const { fetchData } = useFetch();

  // Chart of accounts
  const listAccounts = useCallback(
    async () => fetchData<LedgerAccount[]>({ endpoint: '/accounting/accounts', method: 'GET', silent: true }), [fetchData]);
  const seedChart = useCallback(
    async () => fetchData({ endpoint: '/accounting/accounts/seed', method: 'POST', data: {}, successMessage: 'Default chart created' }), [fetchData]);
  const createAccount = useCallback(
    async (data: any) => fetchData({ endpoint: '/accounting/accounts', method: 'POST', data, successMessage: 'Account created' }), [fetchData]);
  const updateAccount = useCallback(
    async (id: string, data: any) => fetchData({ endpoint: `/accounting/accounts/${id}`, method: 'PUT', data, successMessage: 'Account updated' }), [fetchData]);

  const getConfiguration = useCallback(() => fetchData<AccountingConfiguration>({ endpoint: '/accounting/configuration', method: 'GET', silent: true }), [fetchData]);
  const listPaymentMethods = useCallback(() => fetchData<AccountingMethod[]>({ endpoint: '/accounting/payment-methods', method: 'GET', silent: true }), [fetchData]);
  const savePaymentMethod = useCallback((data: any) => fetchData({ endpoint: '/accounting/payment-methods', method: 'PUT', data, successMessage: 'Payment method saved' }), [fetchData]);
  const savePostingRule = useCallback((data: any) => fetchData({ endpoint: '/accounting/posting-rules', method: 'PUT', data, successMessage: 'Posting rule saved' }), [fetchData]);
  const deletePostingRule = useCallback((id: string) => fetchData({ endpoint: `/accounting/posting-rules/${id}`, method: 'DELETE', successMessage: 'Posting rule removed' }), [fetchData]);
  const quickEntry = useCallback((data: any, preview = false) => fetchData<QuickEntryResult>({ endpoint: `/accounting/quick-entry${preview ? '/preview' : ''}`, method: 'POST', data, ...(preview ? {} : { successMessage: 'Entry posted' }) }), [fetchData]);
  const listTransactions = useCallback((filters: Record<string, any>) => fetchData<{ rows: AccountingSourceTransaction[]; hasMore: boolean }>({ endpoint: `/accounting/transactions${toParams(filters)}`, method: 'GET', silent: true }), [fetchData]);
  const mapTransactions = useCallback((items: any[], preview: boolean) => fetchData<AccountingMappingResult[]>({ endpoint: `/accounting/transactions/${preview ? 'preview' : 'post'}`, method: 'POST', data: { items } }), [fetchData]);

  // Journals
  const listJournals = useCallback(
    async (filters?: Record<string, any>) => fetchData({ endpoint: `/accounting/journals${toParams(filters)}`, method: 'GET', silent: true }), [fetchData]);
  const getJournal = useCallback(
    async (id: string) => fetchData({ endpoint: `/accounting/journals/${id}`, method: 'GET', silent: true }), [fetchData]);
  const createJournal = useCallback(
    async (data: any) => fetchData({ endpoint: '/accounting/journals', method: 'POST', data, successMessage: 'Journal entry posted' }), [fetchData]);
  const voidJournal = useCallback(
    async (id: string) => fetchData({ endpoint: `/accounting/journals/${id}/void`, method: 'POST', data: {}, successMessage: 'Entry voided' }), [fetchData]);
  const syncSales = useCallback(
    async (from?: string, to?: string) => fetchData({ endpoint: `/accounting/sync/sales${toParams({ from, to })}`, method: 'POST', data: {}, successMessage: 'POS sales posted to accounting' }), [fetchData]);
  const listMapCandidates = useCallback(
    async () => fetchData({ endpoint: '/accounting/map/candidates', method: 'GET', silent: true }), [fetchData]);
  const mapToLedger = useCallback(
    async (data: { saleIds?: string[]; purchaseOrderIds?: string[] }) =>
      fetchData({ endpoint: '/accounting/map', method: 'POST', data, successMessage: 'Selected documents posted to the ledger' }), [fetchData]);

  const openingBalanceState = useCallback(
    async () => fetchData({ endpoint: '/accounting/opening-balances', method: 'GET', silent: true }), [fetchData]);
  const balanceOpeningBalances = useCallback(
    async () => fetchData({ endpoint: '/accounting/opening-balances/balance', method: 'POST', data: {}, successMessage: 'Opening balances balanced' }), [fetchData]);

  const getAutoPost = useCallback(
    async () => fetchData({ endpoint: '/accounting/settings/auto-post', method: 'GET', silent: true }), [fetchData]);
  const setAutoPost = useCallback(
    async (enabled: boolean) => fetchData({ endpoint: '/accounting/settings/auto-post', method: 'PUT', data: { enabled } }), [fetchData]);

  // Reports
  const trialBalance = useCallback(
    async (asOf?: string) => fetchData({ endpoint: `/accounting/reports/trial-balance${toParams({ asOf })}`, method: 'GET', silent: true }), [fetchData]);
  const profitAndLoss = useCallback(
    async (from?: string, to?: string, locationId?: string, dateBasis?: DateBasis) => fetchData({ endpoint: `/accounting/reports/profit-and-loss${toParams({ from, to, locationId, dateBasis })}`, method: 'GET', silent: true }), [fetchData]);
  const cashMovement = useCallback((from: string, to: string) => fetchData({ endpoint: `/accounting/reports/cash-movement${toParams({ from, to })}`, method: 'GET', silent: true }), [fetchData]);
  const balanceSheet = useCallback(
    async (asOf?: string) => fetchData({ endpoint: `/accounting/reports/balance-sheet${toParams({ asOf })}`, method: 'GET', silent: true }), [fetchData]);
  const generalLedger = useCallback(
    async (accountId: string, from?: string, to?: string, locationId?: string, performanceDateBasis?: DateBasis) => fetchData({ endpoint: `/accounting/reports/ledger/${accountId}${toParams({ from, to, locationId, performanceDateBasis })}`, method: 'GET', silent: true }), [fetchData]);
  const arAging = useCallback(
    async (asOf?: string) => fetchData({ endpoint: `/accounting/reports/ar-aging${toParams({ asOf })}`, method: 'GET', silent: true }), [fetchData]);
  const apAging = useCallback(
    async (asOf?: string) => fetchData({ endpoint: `/accounting/reports/ap-aging${toParams({ asOf })}`, method: 'GET', silent: true }), [fetchData]);

  // Periods
  const listPeriods = useCallback(
    async () => fetchData({ endpoint: '/accounting/periods', method: 'GET', silent: true }), [fetchData]);
  const createPeriod = useCallback(
    async (data: { startDate: string; endDate: string }) =>
      fetchData({ endpoint: '/accounting/periods', method: 'POST', data, successMessage: 'Period created' }), [fetchData]);
  const closePeriod = useCallback(
    async (id: string, closeBooks = false) =>
      fetchData({ endpoint: `/accounting/periods/${id}/close`, method: 'POST', data: { closeBooks }, successMessage: 'Period closed' }), [fetchData]);
  const reopenPeriod = useCallback(
    async (id: string) =>
      fetchData({ endpoint: `/accounting/periods/${id}/reopen`, method: 'POST', data: {}, successMessage: 'Period reopened' }), [fetchData]);

  // Bank recon
  const listBankStatements = useCallback(
    async (accountId?: string) =>
      fetchData({ endpoint: `/accounting/bank-statements${toParams({ accountId })}`, method: 'GET', silent: true }), [fetchData]);
  const createBankStatement = useCallback(
    async (data: any) =>
      fetchData({ endpoint: '/accounting/bank-statements', method: 'POST', data, successMessage: 'Bank statement created' }), [fetchData]);
  const matchBankLine = useCallback(
    async (lineId: string, journalLineId: string | null) =>
      fetchData({
        endpoint: `/accounting/bank-statements/lines/${lineId}/match`,
        method: 'POST',
        data: { journalLineId },
        successMessage: journalLineId ? 'Matched' : 'Match cleared',
      }), [fetchData]);
  const unmatchedJournalLines = useCallback(
    async (accountId: string, from?: string, to?: string) =>
      fetchData({ endpoint: `/accounting/bank-statements/unmatched/${accountId}${toParams({ from, to })}`, method: 'GET', silent: true }), [fetchData]);

  return useMemo(
    () => ({
      listAccounts, seedChart, createAccount, updateAccount,
      getConfiguration, listPaymentMethods, savePaymentMethod, savePostingRule, deletePostingRule, quickEntry, listTransactions, mapTransactions, cashMovement,
      listJournals, getJournal, createJournal, voidJournal, syncSales, listMapCandidates, mapToLedger,
      openingBalanceState, balanceOpeningBalances, getAutoPost, setAutoPost,
      trialBalance, profitAndLoss, balanceSheet, generalLedger, arAging, apAging,
      listPeriods, createPeriod, closePeriod, reopenPeriod,
      listBankStatements, createBankStatement, matchBankLine, unmatchedJournalLines,
    }),
    [
      listAccounts, seedChart, createAccount, updateAccount,
      getConfiguration, listPaymentMethods, savePaymentMethod, savePostingRule, deletePostingRule, quickEntry, listTransactions, mapTransactions, cashMovement,
      listJournals, getJournal, createJournal, voidJournal, syncSales, listMapCandidates, mapToLedger,
      openingBalanceState, balanceOpeningBalances, getAutoPost, setAutoPost,
      trialBalance, profitAndLoss, balanceSheet, generalLedger, arAging, apAging,
      listPeriods, createPeriod, closePeriod, reopenPeriod,
      listBankStatements, createBankStatement, matchBankLine, unmatchedJournalLines,
    ]
  );
};

export default useAccounting;
