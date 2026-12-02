/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useCallback } from 'react';
import useFetch from './useFetch';

export type IndustryType = 'ELECTRONICS' | 'CLOTHING' | 'GENERAL';

export interface BusinessProfileData {
  id?: string;
  name: string;
  logo: string;
  address: string;
  telephone: string;
  email: string;
  city?: string;
  postalCode?: string;
  district?: string;
  countryCode?: string;
  baseCurrency?: string;
  timezone?: string;
  locale?: string;
  industryType?: IndustryType;
  reportIncludeJobsheet?: boolean;
  reportIncludeSupplierPayment?: boolean;
  /** Deduct damaged / expired / internally consumed stock in profit & loss. */
  reportIncludeStockLoss?: boolean;
  /**
   * completed = delivered/completed orders only (default).
   * all = include in-progress / paid-but-not-delivered sales in the period.
   */
  reportSalesMode?: 'completed' | 'all';
  posAutoPrintOnSale?: boolean;
  posAutoCashDrawer?: boolean;
  posDefaultFormat?: '80mm' | '58mm' | 'a4' | 'a3';
  sameBarcodeSameInventory?: boolean;
  courierStockAdjustmentOnly?: boolean;
  centralizedInventoryEnabled?: boolean;
  centralInventoryLocationId?: string;
  posStaffDiscountHidden?: boolean;
  /** When true, staff cannot view product cost prices. */
  posStaffCostHidden?: boolean;
  /** When true, staff cannot see cash drawer balances/expected cash. */
  posStaffCashDrawerBalanceHidden?: boolean;
  /** When true, staff cannot add/adjust stock even with permissions. */
  posStaffAddStockDisabled?: boolean;
  posCustomerDisplayEnabled?: boolean;
  /** When true, STAFF may delete leads (Admin/Manager always may). Default off. */
  posStaffLeadDeleteEnabled?: boolean;
  /** When true, Quick POS allows two sequential percentage discounts. */
  posEnableMultipleDiscounts?: boolean;
  /** When true, Quick POS can set an optional past sale date. */
  posAllowBackdatedSales?: boolean;
  posMaxDiscountPercent?: number | null;
  posMaxDiscountAmount?: number | null;
  posSaleNumberIncludeBranchCode?: boolean;
  posMaxCustomerAdvanceBalance?: number | null;
  posDefaultDiscountType?: 'FIXED' | 'PERCENTAGE';
  posDefaultDiscountValue?: number;
  staffManagementEnabled?: boolean;
  supplierOrdersEnabled?: boolean;
  /** Master switch for the warranty feature. Off until the org turns it on. */
  warrantyEnabled?: boolean;
  /** Create a warranty card automatically when a warrantied product is sold. */
  warrantyAutoGenerate?: boolean;
  website?: string;
  whatsappGroupLink?: string;
  taxId?: string;
  invoiceTaxRate?: number;
  invoiceTaxLabel?: 'VAT' | 'GST' | 'Tax';
  invoiceTaxIncluded?: boolean;
  invoiceCurrency?: string;
  invoiceBankDetails?: {
    bankName?: string;
    accountName?: string;
    branchCode?: string;
    accountNumber?: string;
    reference?: string;
  };
  invoicePaymentLinks?: {
    paypalUrl?: string;
    payIdNumber?: string;
    payIdName?: string;
  };
  invoiceStripePublishableKey?: string;
  hasInvoiceStripeSecret?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

const useBusinessProfile = () => {
  const [businessData, setBusinessData] = useState<BusinessProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  const { fetchData: fetchBusiness } = useFetch('/business');
  const { fetchData: updateBusinessFetch, loading: updatingBusiness } = useFetch();

  // Load business profile data
  const loadBusinessProfile = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetchBusiness({  method: 'GET', silent:true, });
      if (response?.success && response.data) {
        setBusinessData(response.data as BusinessProfileData);
      }
    } catch (error) {
      console.error('Failed to load business profile:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Update business profile
  const updateBusinessProfile = async (formData: FormData) => {
    try {
      const response = await updateBusinessFetch({
        method: 'PUT',
        endpoint: '/business',
        data: formData,
        contentType: 'multipart/form-data',
      });

      if (response?.success) {
        await loadBusinessProfile(); // Reload business profile data
        return { success: true, message: 'Business profile updated successfully!' };
      }

      return { success: false, message: response?.message || 'Failed to update business profile' };
    } catch (error) {
      console.error('Error updating business profile:', error);
      return { success: false, message: 'Failed to update business profile' };
    }
  };

  // Update org-level POS settings
  const updatePOSSettings = async (settings: {
    posAutoPrintOnSale?: boolean;
    posAutoCashDrawer?: boolean;
    posDefaultFormat?: '80mm' | '58mm' | 'a4' | 'a3';
    whatsappGroupLink?: string;
    sameBarcodeSameInventory?: boolean;
    courierStockAdjustmentOnly?: boolean;
    centralizedInventoryEnabled?: boolean;
    centralInventoryLocationId?: string;
    posStaffDiscountHidden?: boolean;
    posStaffCostHidden?: boolean;
    posStaffCashDrawerBalanceHidden?: boolean;
    posStaffAddStockDisabled?: boolean;
    posCustomerDisplayEnabled?: boolean;
    posEnableMultipleDiscounts?: boolean;
    posAllowBackdatedSales?: boolean;
    posMaxDiscountPercent?: number | null;
    posMaxDiscountAmount?: number | null;
    posSaleNumberIncludeBranchCode?: boolean;
    posMaxCustomerAdvanceBalance?: number | null;
    posDefaultDiscountType?: 'FIXED' | 'PERCENTAGE';
    posDefaultDiscountValue?: number;
    staffManagementEnabled?: boolean;
    supplierOrdersEnabled?: boolean;
    warrantyEnabled?: boolean;
    warrantyAutoGenerate?: boolean;
    posStaffLeadDeleteEnabled?: boolean;
  }) => {
    try {
      const response = await updateBusinessFetch({
        method: 'PUT',
        endpoint: '/business',
        data: settings,
      });

      if (response?.success) {
        await loadBusinessProfile();
        return { success: true, message: 'POS settings updated successfully!' };
      }

      return { success: false, message: response?.message || 'Failed to update POS settings' };
    } catch (error) {
      console.error('Error updating POS settings:', error);
      return { success: false, message: 'Failed to update POS settings' };
    }
  };

  // Update report settings (JSON, no file upload needed)
  const updateReportSettings = async (settings: {
    reportIncludeJobsheet?: boolean;
    reportIncludeSupplierPayment?: boolean;
    reportIncludeStockLoss?: boolean;
    reportSalesMode?: 'completed' | 'all';
  }) => {
    try {
      const response = await updateBusinessFetch({
        method: 'PUT',
        endpoint: '/business',
        data: settings,
      });

      if (response?.success) {
        await loadBusinessProfile();
        return { success: true, message: 'Report settings updated successfully!' };
      }

      return { success: false, message: response?.message || 'Failed to update report settings' };
    } catch (error) {
      console.error('Error updating report settings:', error);
      return { success: false, message: 'Failed to update report settings' };
    }
  };

  return {
    businessData,
    loading,
    updatingBusiness,
    loadBusinessProfile,
    updateBusinessProfile,
    updatePOSSettings,
    updateReportSettings,
  };
};

export default useBusinessProfile;
