import { useEffect } from "react";
import { usePermissions } from "./usePermissions";
import useBusinessProfile from "./useBusinessProfile";

/**
 * Org setting `posStaffAddStockDisabled`: when on, staff cannot add/adjust
 * stock even with inventory/product permissions. Admin / Manager / Super Admin
 * always can.
 */
export function useCanAddStock(hasStockPermission: boolean): boolean {
  const { isSuperAdmin, isAdmin, isManager } = usePermissions();
  const { businessData, loadBusinessProfile } = useBusinessProfile();

  useEffect(() => {
    if (!businessData) {
      void loadBusinessProfile();
    }
  }, [businessData, loadBusinessProfile]);

  if (isSuperAdmin || isAdmin || isManager) return true;
  if (!hasStockPermission) return false;
  // Safer default while profile loads: block stock add for non-privileged users.
  if (!businessData) return false;
  return !(businessData.posStaffAddStockDisabled ?? false);
}

export default useCanAddStock;
