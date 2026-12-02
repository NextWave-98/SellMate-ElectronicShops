import { useCallback } from 'react';
import useFetch from './useFetch';

export type DrawerStatus = 'OPEN' | 'CLOSED';

export interface CashDrawerRecord {
  id: string;
  status: DrawerStatus;
  openingBalance: number;
  closingBalance: number | null;
  expectedClosingBalance: number;
  variance: number | null;
  openedAt: string;
  closedAt: string | null;
  openedBy: string | { name: string } | null;
  closedBy: string | { name: string } | null;
  notes: string | null;
  openingNotes?: string | null;
  closingNotes?: string | null;
  openingDenominations?: Record<string, number> | null;
  closingDenominations?: Record<string, number> | null;
}

export interface BranchDrawerOverviewItem {
  locationId: string;
  locationName: string;
  locationCode: string | null;
  locationType: string;
  status: DrawerStatus;
  todayOpenCount: number;
  activeDrawer: {
    id: string;
    openingBalance: number;
    expectedClosingBalance: number;
    openedAt: string;
    openedBy: string;
    notes: string | null;
  } | null;
  todaySessions: Array<{
    id: string;
    status: DrawerStatus;
    openingBalance: number;
    closingBalance: number | null;
    expectedClosingBalance: number;
    variance: number | null;
    openedAt: string;
    closedAt: string | null;
    openedBy: string;
    closedBy: string | null;
  }>;
}

export interface BranchesDrawerOverview {
  date: string;
  summary: {
    totalBranches: number;
    openNow: number;
    closedNow: number;
    totalOpensToday: number;
  };
  branches: BranchDrawerOverviewItem[];
}

export interface DayBalanceSummary {
  /** null when no drawer has been opened for the requested day */
  drawer: CashDrawerRecord | null;
  todaySales: {
    totalSalesCount: number;
    totalRevenue: number;
    totalPOSSalesCount: number;
    totalPOSRevenue: number;
    totalDiscounts: number;
    statusBreakdown: {
      completed: number;
      pending: number;
      cancelled: number;
      refunded: number;
    };
  };
  paymentBreakdown: {
    cash: number;
    card: number;
    bankTransfer: number;
    mobilePayment: number;
    other: number;
  };
  cashFlow: {
    openingBalance: number;
    cashSalesReceived: number;
    cashRefunds?: number;
    pettyCashOut?: number;
    totalExpectedCash: number;
    closingBalance: number | null;
    variance: number | null;
  };
}

const useCashDrawer = () => {
  const fetch = useFetch();

  const openDrawer = useCallback(
    async (
      locationId: string,
      openingBalance: number,
      notes?: string,
      extra?: { openingDenominations?: Record<string, number> },
    ) => {
      return fetch.fetchData({
        endpoint: '/cash-drawer/open',
        method: 'POST',
        data: {
          locationId,
          openingBalance,
          notes,
          openingNotes: notes,
          openingDenominations: extra?.openingDenominations,
        },
      });
    },
    [fetch]
  );

  const closeDrawer = useCallback(
    async (
      drawerId: string,
      closingBalance: number,
      notes?: string,
      extra?: { closingDenominations?: Record<string, number> },
    ) => {
      return fetch.fetchData({
        endpoint: `/cash-drawer/${drawerId}/close`,
        method: 'POST',
        data: {
          closingBalance,
          notes,
          closingNotes: notes,
          closingDenominations: extra?.closingDenominations,
        },
      });
    },
    [fetch]
  );

  const fetchDrawerReceiptHtml = useCallback(
    async (drawerId: string, format: 'a4' | '80mm' | '54mm' = '80mm'): Promise<string | null> => {
      try {
        const result = await fetch.fetchData({
          method: 'GET',
          endpoint: `/cash-drawer/${drawerId}/receipt/html?format=${format}`,
          responseType: 'blob',
          silent: true,
        });
        if (!result || !(result instanceof Blob)) return null;
        const html = await (result as Blob).text();
        if (!html?.includes('<html')) return null;
        return html;
      } catch {
        return null;
      }
    },
    [fetch],
  );

  const getActiveDrawer = useCallback(
    async (locationId: string) => {
      return fetch.fetchData({
        endpoint: `/cash-drawer/active?locationId=${locationId}`,
        method: 'GET',
        silent: true,
      });
    },
    [fetch]
  );

  const getDayBalance = useCallback(
    async (locationId: string, date?: string) => {
      const params = new URLSearchParams({ locationId });
      if (date) params.append('date', date);
      return fetch.fetchData({
        endpoint: `/cash-drawer/day-balance?${params.toString()}`,
        method: 'GET',
        silent: true,
      });
    },
    [fetch]
  );

  const getDrawerHistory = useCallback(
    async (
      locationId?: string,
      page = 1,
      limit = 20,
      range?: { startDate?: string; endDate?: string },
    ) => {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (locationId) params.append('locationId', locationId);
      if (range?.startDate) params.append('startDate', range.startDate);
      if (range?.endDate) params.append('endDate', range.endDate);
      return fetch.fetchData({
        endpoint: `/cash-drawer/history?${params.toString()}`,
        method: 'GET',
        silent: true,
      });
    },
    [fetch]
  );

  const getBranchesOverview = useCallback(
    async (opts?: string | { date?: string; startDate?: string; endDate?: string }) => {
      const params = new URLSearchParams();
      if (typeof opts === 'string') {
        if (opts) params.append('date', opts);
      } else if (opts) {
        if (opts.startDate) params.append('startDate', opts.startDate);
        if (opts.endDate) params.append('endDate', opts.endDate);
        if (opts.date && !opts.startDate) params.append('date', opts.date);
      }
      const qs = params.toString();
      return fetch.fetchData({
        endpoint: `/cash-drawer/overview${qs ? `?${qs}` : ''}`,
        method: 'GET',
        silent: true,
      });
    },
    [fetch]
  );

  return {
    openDrawer,
    closeDrawer,
    fetchDrawerReceiptHtml,
    getActiveDrawer,
    getDayBalance,
    getDrawerHistory,
    getBranchesOverview,
    loading: fetch.loading,
  };
};

export default useCashDrawer;
