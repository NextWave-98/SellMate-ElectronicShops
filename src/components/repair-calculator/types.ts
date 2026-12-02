export interface Master { id: string; name: string; aliases: string[]; active: boolean; brandId?: string }
export interface ServiceRule {
  productId: string; fee: string; maxDiscountBps: number; requiresPart: boolean; online: boolean;
  overrides: Array<{ brandId?: string; modelId?: string; categoryId?: string; fee?: string; maxDiscountBps?: number }>;
  /** Omit to inherit organization defaults; empty array means no charges from that table for this service. */
  defaultBrandAmount?: string;
  defaultModelAmount?: string;
  brandAmounts?: Array<{ id: string; amount: string }>;
  modelAmounts?: Array<{ id: string; amount: string }>;
  categoryAmounts?: Array<{ id: string; amount: string }>;
  ranges?: Array<{ from: string; amount: string }>;
}
export interface PricingProfile {
  enabled: boolean; defaultBrandAmount: string; defaultModelAmount: string;
  brandAmounts: Array<{ id: string; amount: string }>; modelAmounts: Array<{ id: string; amount: string }>;
  modelMode: 'ADD' | 'REPLACE'; brandFrequency: 'JOB' | 'REPAIR'; modelFrequency: 'JOB' | 'REPAIR';
  rangeScope: 'JOB' | 'REPAIR'; categoryScope: 'PART' | 'JOB_CATEGORY'; roundingScope: 'JOB' | 'REPAIR'; rounding: string;
  discountMode: 'SERVICE' | 'ORGANIZATION'; maxDiscountBps: number; services: ServiceRule[];
  onlineLocationId?: string; onlineWebsiteOrigin?: string;
  categorySource?: 'LEGACY' | 'PRODUCT'; categoryAmounts?: Array<{ id: string; amount: string }>;
  categories: Array<{ id: string; name: string; amount: string; active: boolean }>;
  ranges: Array<{ from: string; amount: string }>;
  productCategories: Array<{ productId: string; categoryId: string }>;
  compatibility: Array<{ modelId: string; serviceProductId: string; productId?: string; categoryId?: string }>;
}
export interface ProfileRecord { revision: number; publishedRevision: number | null; draft: PricingProfile; published: PricingProfile | null; productLabels?: Record<string, string> }
export interface CalculationInput {
  locationId: string; brandId: string; modelId?: string; discount: string;
  lines: Array<{ id: string; serviceProductId: string; parts: Array<{ productId: string; quantity: number; categoryId?: string }> }>;
}
export interface StockOption { id: string; name: string; sku?: string; productCode?: string; barcode?: string; brand?: string | null; model?: string | null; brandId?: string | null; deviceModelId?: string | null; categoryId?: string | null; repairDetails?: { categoryId?: string; compatibleModelIds?: string[] }; availableQuantity: number; costPrice?: string | number | null; hasCost: boolean }
export interface CalculatorOptions {
  brands: Master[]; models: Master[]; locations: Array<{ id: string; name: string }>;
  enabled: boolean; profileRevision: number | null;
  categorySource?: 'LEGACY' | 'PRODUCT';
  catalogCategories?: Array<{ id: string; name: string; parentId?: string; active: boolean }>;
  services: Array<{ id: string; name: string; requiresPart: boolean; configured: boolean }>;
  categories: Array<{ id: string; name: string }>; productCategories: PricingProfile['productCategories']; compatibility: PricingProfile['compatibility'];
}
export interface Calculation {
  engineVersion: 2; input: CalculationInput; profileRevision: number; brandName: string; modelName: string | null;
  locationName: string; calculatedAt: string; sellingPrice: string; total: string; discount: string;
  maximumDiscount: string; minimumPrice: string; partCostTotal?: string; serviceCharge?: string;
  profitAtFullPrice?: string; profitAtFinalPrice?: string; sharedCharges?: Record<string, string>; roundingAdjustment?: string;
  warnings: string[];
  lines: Array<{ id: string; serviceProductId: string; serviceName: string; sellingPrice: string; discount: string; total: string;
    partCost?: string; charges?: Record<string, string>; sharedCharge?: string; roundingAdjustment?: string; maxDiscountBps?: number;
    parts: Array<{ productId: string; name: string; quantity: number; unitCost?: string; costTotal?: string; categoryId?: string; categoryName?: string; availableQuantity: number }> }>;
}
export interface SavedCalculation { id: string; snapshot: Calculation; input: CalculationInput; customerNote: string; jobSheetId: string | null; createdAt?: string }
export interface JobPricing { revision: number; status: string; locationId: string; snapshot: Calculation | null; products: Array<{ productId: string; quantity: number; status: string; actualCost?: string; costBasis?: string }> }
export const inputClass = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100';
