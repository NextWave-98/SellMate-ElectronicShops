import { useEffect } from "react";
import { usePermissions } from "./usePermissions";
import useBusinessProfile from "./useBusinessProfile";

/**
 * Org setting `posStaffCostHidden`: when on, staff never see product cost
 * prices even with products.* permissions. Admin / Manager / Super Admin
 * always see cost.
 */
export function useCanViewProductCost(): boolean {
  const { isSuperAdmin, isAdmin, isManager } = usePermissions();
  const { businessData, loadBusinessProfile } = useBusinessProfile();

  useEffect(() => {
    if (!businessData) {
      void loadBusinessProfile();
    }
  }, [businessData, loadBusinessProfile]);

  if (isSuperAdmin || isAdmin || isManager) return true;
  // Safer default while profile loads: hide cost from non-privileged users.
  if (!businessData) return false;
  return !(businessData.posStaffCostHidden ?? false);
}

export default useCanViewProductCost;
