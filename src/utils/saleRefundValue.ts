/** Allocate the invoiced merchandise value, including bill discounts and tax.
 * Delivery is not a returned product. Cumulative cents keep allocations exact.
 * Keep this helper in sync with the other application's saleRefundValue.ts.
 */
type RefundValueLine = { id?: unknown; quantity?: unknown; subtotal?: unknown; totalPrice?: unknown; unitPrice?: unknown; isFreeItem?: unknown };
export function billedLineValues(sale: { totalAmount?: unknown; courierCharge?: unknown }, items: RefundValueLine[]): number[] {
  // ID order is stable across the different sale-detail joins and refund queries.
  const weighted = items.map((item, index) => ({
    index, key: String(item.id ?? index),
    weight: item.isFreeItem ? 0 : Math.max(0, Number(item.subtotal ?? item.totalPrice ?? Number(item.unitPrice || 0) * Number(item.quantity || 0)) || 0),
  })).sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : a.index - b.index);
  const sum = weighted.reduce((total, item) => total + item.weight, 0);
  const total = Math.max(0, Math.round((Number(sale.totalAmount || 0) - Number(sale.courierCharge || 0)) * 100));
  let cumulative = 0, allocated = 0;
  const values = new Array<number>(items.length).fill(0);
  for (const item of weighted) {
    cumulative += item.weight;
    const through = sum > 0 ? Math.round(total * cumulative / sum) : 0;
    values[item.index] = (through - allocated) / 100;
    allocated = through;
  }
  return values;
}
/** Round at quantity boundaries so repeated partial returns exhaust each line exactly. */
export function returnedLineValue(value: number, sold: number, quantity: number, alreadyReturned = 0): number {
  if (sold <= 0) return 0;
  const through = (q: number) => Math.round(value * 100 * Math.min(sold, Math.max(0, q)) / sold);
  return (through(alreadyReturned + quantity) - through(alreadyReturned)) / 100;
}

/** Match old product-only returns after exact sale-line returns, as the server does. */
export function returnedSaleQuantities(
  items: Array<{ id?: unknown; productId?: unknown; quantity?: unknown }>,
  refunds: Array<{ refundItems?: Array<{ saleItemId?: unknown; productId?: unknown; quantity?: unknown }> }>,
): Map<string, number> {
  const returned = new Map<string, number>();
  const legacy = new Map<string, number>();
  for (const refund of refunds) for (const item of refund.refundItems || []) {
    const key = String(item.saleItemId || item.productId || '');
    const target = item.saleItemId ? returned : legacy;
    target.set(key, (target.get(key) || 0) + Number(item.quantity || 0));
  }
  for (const [productId, quantity] of legacy) {
    let left = quantity;
    for (const line of items.filter(line => String(line.productId) === productId)) {
      const id = String(line.id);
      const take = Math.min(left, Math.max(0, Number(line.quantity) - (returned.get(id) || 0)));
      returned.set(id, (returned.get(id) || 0) + take);
      left -= take;
    }
  }
  return returned;
}
