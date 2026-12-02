import { useCallback } from "react";
import useFetch from "./useFetch";

export interface HeldCartSnapshot {
  cart: Array<Record<string, unknown>>;
  customer?: {
    id?: string;
    name?: string;
    phone?: string;
    email?: string;
    loyaltyPoints?: number;
  };
  discountAmount?: string;
  discountType?: "FIXED" | "PERCENTAGE";
  /** Second sequential % when org multiple-discounts is enabled. */
  discountPercent2?: string;
  notes?: string;
  loyaltyRedeemInput?: string;
}

export interface PosHeldCartRecord {
  id: string;
  locationId: string;
  heldById: string;
  note?: string | null;
  itemCount: number;
  totalAmount: number;
  cartJson: HeldCartSnapshot;
  createdAt: string;
  heldBy?: { id: string; name?: string; email?: string };
}

function isOk(res: { success?: boolean; status?: boolean; data?: unknown } | null) {
  if (!res) return false;
  if (res.success === true || res.status === true) return true;
  return res.data != null;
}

const usePosHeldCart = () => {
  const { fetchData } = useFetch();

  const listHeldCarts = useCallback(
    async (locationId: string) => {
      return fetchData({
        endpoint: `/pos/held-carts?locationId=${encodeURIComponent(locationId)}`,
        method: "GET",
        silent: true,
      });
    },
    [fetchData],
  );

  const createHeldCart = useCallback(
    async (payload: {
      locationId: string;
      note?: string;
      cartJson: HeldCartSnapshot;
      itemCount: number;
      totalAmount: number;
    }) => {
      const res = await fetchData({
        endpoint: "/pos/held-carts",
        method: "POST",
        data: payload,
        silent: false,
        successMessage: "Cart held — open Parked with Shift+P",
      });
      if (!res) return { success: false, message: "Failed to hold cart", ok: false };
      return { ...res, ok: isOk(res) };
    },
    [fetchData],
  );

  const getHeldCart = useCallback(
    async (id: string) => {
      const res = await fetchData({
        endpoint: `/pos/held-carts/${id}`,
        method: "GET",
        silent: true,
      });
      if (!res) return { success: false, message: "Held cart not found", ok: false };
      return { ...res, ok: isOk(res) };
    },
    [fetchData],
  );

  const discardHeldCart = useCallback(
    async (id: string) => {
      const res = await fetchData({
        endpoint: `/pos/held-carts/${id}`,
        method: "DELETE",
        silent: false,
        successMessage: "Held cart discarded",
      });
      if (!res) return { success: false, message: "Failed to discard", ok: false };
      return { ...res, ok: isOk(res) };
    },
    [fetchData],
  );

  return { listHeldCarts, createHeldCart, getHeldCart, discardHeldCart };
};

export default usePosHeldCart;
