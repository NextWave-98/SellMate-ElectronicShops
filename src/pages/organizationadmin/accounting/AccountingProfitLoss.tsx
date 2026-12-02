import type { DateBasis } from "@/types/reports.types";
import LocalizedProfitLoss from "./LocalizedProfitLoss";

type ReportLine = { id: string; code: string; name: string; amount: number };
export interface FinancialProfitLoss {
  from: string | null;
  to: string | null;
  locationId?: string | null;
  income: ReportLine[];
  directCosts: ReportLine[];
  operatingExpenses: ReportLine[];
  totalIncome: number;
  totalDirectCost: number;
  totalExpense: number;
  grossProfit: number;
  grossMargin: number | null;
  netProfit: number;
  basis?: 'LEDGER' | 'OPERATIONS';
  dateBasis?: DateBasis;
  missingCostCount?: number;
  dataQuality?: { isComplete: boolean; issues: { code: string; count: number; message: string; affectsProfit: boolean }[] };
  activity?: {
    saleReceived: number; jobsheetReceived: number; supplierPaid: number;
    jobsheetOutstanding: number; jobsheetAdvances: number; supplierScope: string;
    methods: { source: string; method: string; amount: number }[];
  };
  unpostedCount?: number;
  comparison?: { from: string; to: string; netProfit: number; change: number; changePercent: number | null; isComplete?: boolean } | null;
}

export default LocalizedProfitLoss;
