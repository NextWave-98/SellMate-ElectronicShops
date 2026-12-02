import { useEffect } from "react";
import { usePermissions } from "./usePermissions";
import useBusinessProfile from "./useBusinessProfile";

/**
 * Org setting `posStaffCashDrawerBalanceHidden`: when on, staff never see
 * cash drawer balances / expected cash / register totals. Admin / Manager /
 * Super Admin always see balances.
 */
export function useCanViewCashDrawerBalance(): boolean {
  const { isSuperAdmin, isAdmin, isManager } = usePermissions();
  const { businessData, loadBusinessProfile } = useBusinessProfile();

  useEffect(() => {
    if (!businessData) {
      void loadBusinessProfile();
    }
  }, [businessData, loadBusinessProfile]);

  if (isSuperAdmin || isAdmin || isManager) return true;
  // Safer default while profile loads: hide balances from non-privileged users.
  if (!businessData) return false;
  return !(businessData.posStaffCashDrawerBalanceHidden ?? false);
}

export default useCanViewCashDrawerBalance;
