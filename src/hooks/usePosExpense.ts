import { useCallback } from "react";
import useFetch from "./useFetch";

export interface PosExpenseRecord {
  id: string;
  locationId: string;
  amount: number;
  category: string;
  note?: string | null;
  status: "POSTED" | "VOID";
  createdAt: string;
  updatedAt?: string;
  accountingMethod?: string | null;
  createdBy?: { id: string; name?: string };
}

export interface PosDaySummary {
  date: string;
  locationId: string;
  timezone: string;
  salesCount: number;
  revenue: number;
  cogs: number;
  refunds: number;
  cashRefunds: number;
  pettyExpenses: number;
  grossProfit: number;
  netProfit: number;
}

const usePosExpense = () => {
  const { fetchData } = useFetch();

  const listExpenses = useCallback(
    async (locationId: string, date?: string) => {
      const qs = new URLSearchParams({ locationId });
      if (date) qs.set("date", date);
      return fetchData({
        endpoint: `/pos/expenses?${qs.toString()}`,
        method: "GET",
        silent: true,
      });
    },
    [fetchData],
  );

  const createExpense = useCallback(
    async (payload: {
      locationId: string;
      amount: number;
      category?: string;
      accountingMethod?: string;
      note?: string;
      date?: string;
    }) => {
      return fetchData({
        endpoint: "/pos/expenses",
        method: "POST",
        data: payload,
        silent: true,
      });
    },
    [fetchData],
  );

  const voidExpense = useCallback(
    async (id: string) => {
      return fetchData({
        endpoint: `/pos/expenses/${id}`,
        method: "DELETE",
        silent: true,
      });
    },
    [fetchData],
  );

  const updateExpense = useCallback(
    async (id: string, payload: { amount: number; category: string; note?: string; date: string }) =>
      fetchData({ endpoint: `/pos/expenses/${id}`, method: 'PUT', data: payload, silent: true }),
    [fetchData],
  );

  const getDaySummary = useCallback(
    async (locationId: string, date?: string) => {
      const qs = new URLSearchParams({ locationId });
      if (date) qs.set("date", date);
      return fetchData({
        endpoint: `/pos/expenses/day-summary?${qs.toString()}`,
        method: "GET",
        silent: true,
      });
    },
    [fetchData],
  );

  return { listExpenses, createExpense, updateExpense, voidExpense, getDaySummary };
};

export default usePosExpense;
