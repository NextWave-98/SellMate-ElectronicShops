export type TaxMode = 'NONE' | 'INCLUSIVE' | 'EXCLUSIVE';
const money = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
/** Discounts use the same basis as the quoted prices. Delivery is separate;
 * its tax treatment must be priced explicitly in the reviewed country pack. */
export function calculateDocumentTax(subtotal: number, discount: number, mode: TaxMode, rate: number) {
  if (![subtotal, discount, rate].every(Number.isFinite) || subtotal < 0 || discount < 0 || discount > subtotal || rate < 0 || rate > 100) throw new RangeError('Invalid tax calculation inputs');
  const taxable = money(subtotal - discount);
  const net = mode === 'INCLUSIVE' ? money(taxable / (1 + rate / 100)) : taxable;
  const tax = mode === 'NONE' ? 0 : mode === 'INCLUSIVE' ? money(taxable - net) : money(net * rate / 100);
  return { taxable, net, tax, total: mode === 'INCLUSIVE' ? taxable : money(net + tax) };
}
