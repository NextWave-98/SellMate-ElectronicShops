export const ReportType = {
  SALES : 'sales',
  PROFIT_LOSS : 'profit_loss',
  INVENTORY : 'inventory',
  STAFF_PERFORMANCE : 'staff_performance',
  CUSTOMER_ANALYSIS : 'customer_analysis',
  SHOP_PERFORMANCE : 'shop_performance',
  JOBSHEET : 'jobsheet',
  PAYMENT_METHOD : 'payment_method',
  STOCK_LOSS : 'stock_loss',
  CASH_DRAWER : 'cash_drawer',
  RETURNS : 'returns',
  EXPENSES : 'expenses',
} as const;

export type ReportType = (typeof ReportType)[keyof typeof ReportType];

export const ReportPeriod = {
  TODAY : 'today',
  WEEK : 'week',
  MONTH : 'month',
  QUARTER : 'quarter',
  FISCAL_QUARTER:'fiscal_quarter',
  FISCAL_YEAR:'fiscal_year',
  YEAR : 'year',
  CUSTOM : 'custom',
} as const;

export type ReportPeriod = (typeof ReportPeriod)[keyof typeof ReportPeriod];

export const SalesView = {
  TOTAL: 'total',
  COURIER: 'courier',
  OFFLINE: 'offline',
} as const;

export type SalesView = (typeof SalesView)[keyof typeof SalesView];

export const DateBasis = {
  CREATED: 'created',
  UPDATED: 'updated',
  ACTIVITY: 'activity',
} as const;

export type DateBasis = (typeof DateBasis)[keyof typeof DateBasis];

export const dateBasisLabels: Record<DateBasis, string> = {
  created: 'Created date',
  updated: 'Updated date',
  activity: 'Activity / accounting date',
};

export interface SalesReport {
  period: string;
  salesView?: SalesView;
  summary: {
    totalSales: number;
    totalRevenue: number;
    totalPaid: number;
    totalRefunded: number;
    netRevenue: number;
    totalProfit: number;
    profitMargin: number;
    averageOrderValue: number;
  };
  topProducts: Array<{
    productId: string;
    productName: string;
    sku: string;
    category: string;
    quantity: number;
    avgUnitPrice: number;
    revenue: number;
    cogs: number;
    profit: number;
    profitMargin: number | string;
    orderCount: number;
    sales: number;
  }>;
  itemWise?: SalesReport['topProducts'];
  topLocations: Array<{
    locationId: string;
    locationName: string;
    sales: number;
    revenue: number;
    profit: number;
  }>;
  salesByDay: Array<{
    date: string;
    sales: number;
    revenue: number;
  }>;
  orders?: Array<Record<string, unknown>>;
  saleTransactions?: Array<Record<string, unknown>>;
}

export interface ProfitLossReport {
  period: string;
  totalRevenue: number;
  costOfGoodsSold: number;
  grossProfit: number;
  operatingExpenses: {
    salaries: number;
    rent: number;
    utilities: number;
    marketing: number;
    other: number;
    total: number;
  };
  netProfit: number;
  profitMargin: number;
}

export interface InventoryReport {
  totalItems: number;
  totalValue: number;
  lowStockItems: number;
  outOfStockItems: number;
  excessStockItems: number;
  inventoryTurnover: number;
  fastMovingItems: Array<{
    productName: string;
    quantity: number;
    turnoverRate: number;
  }>;
  slowMovingItems: Array<{
    productName: string;
    quantity: number;
    daysInStock: number;
  }>;
}

export interface StaffPerformanceReport {
  period: string;
  topPerformers: Array<{
    staffName: string;
    totalSales: number;
    revenue: number;
    rating: number;
  }>;
  attendanceRate: number;
  averageSalesPerStaff: number;
}
