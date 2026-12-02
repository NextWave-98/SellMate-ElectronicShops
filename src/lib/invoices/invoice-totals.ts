import { formatMoneyAmount } from '../../utils/currency';
export interface InvoiceTotalsItem {
  hours?: number;
  quantity?: number;
  rate?: number;
  monthly?: boolean;
}

export interface InvoiceTotalsInput {
  items: InvoiceTotalsItem[];
  discount?: number;
  taxRate?: number;
  taxIncluded?: boolean;
  taxMode?: 'NONE' | 'INCLUSIVE' | 'EXCLUSIVE';
  depositPaid?: number;
}

export interface InvoiceTotals {
  subtotal: number;
  discountAmt: number;
  taxable: number;
  exTax: number;
  tax: number;
  total: number;
  balance: number;
}

export function calcInvoiceTotals(input: InvoiceTotalsInput): InvoiceTotals {
  const subtotal = input.items.reduce((s, i) => {
    if (i.monthly) return s;
    const qty = Number(i.hours ?? i.quantity ?? 0) || 0;
    return s + qty * (Number(i.rate) || 0);
  }, 0);
  const discountAmt = Number(input.discount) || 0;
  const taxable = Math.round((subtotal - discountAmt + Number.EPSILON) * 100) / 100;
  const taxRate = Number(input.taxRate ?? 0) || 0;
  const mode = input.taxMode || (input.taxIncluded ? 'INCLUSIVE' : 'NONE');

  let tax: number;
  let exTax: number;
  let total: number;

  if (mode === 'INCLUSIVE') {
    const divisor = 1 + taxRate / 100;
    exTax = Math.round((divisor > 0 ? taxable / divisor : taxable) * 100) / 100;
    tax = taxable - exTax;
    total = taxable;
  } else {
    exTax = taxable;
    tax = mode === 'EXCLUSIVE' ? Math.round((taxable * taxRate / 100 + Number.EPSILON) * 100) / 100 : 0;
    total = taxable + tax;
  }

  tax = Math.round(tax * 100) / 100;
  exTax = Math.round(exTax * 100) / 100;
  total = Math.round(total * 100) / 100;
  const balance = Math.round((total - (Number(input.depositPaid) || 0)) * 100) / 100;
  return { subtotal, discountAmt, taxable, exTax, tax, total, balance };
}

export function buildTotalsDisplayLines(
  totals: InvoiceTotals,
  opts: { taxMode?: 'NONE' | 'INCLUSIVE' | 'EXCLUSIVE'; taxIncluded?: boolean; taxRate?: number; taxLabel?: string },
): Array<{ label: string; value: string; bold?: boolean }> {
  const taxRate = opts.taxRate ?? 0;
  const taxLabel = opts.taxLabel || 'VAT';
  const lines: Array<{ label: string; value: string; bold?: boolean }> = [
    { label: 'Subtotal', value: formatMoneyAmount(totals.subtotal) },
  ];
  if (totals.discountAmt > 0) {
    lines.push({ label: 'Discount', value: `-${formatMoneyAmount(totals.discountAmt)}` });
  }
  if (opts.taxMode === 'EXCLUSIVE') {
    lines.push({ label: `${taxLabel} (${taxRate}%)`, value: formatMoneyAmount(totals.tax) });
    lines.push({ label: 'Total', value: formatMoneyAmount(totals.total), bold: true });
  } else if (opts.taxMode === 'INCLUSIVE' || (!opts.taxMode && opts.taxIncluded)) {
    lines.push({ label: `${taxLabel} included (${taxRate}%)`, value: formatMoneyAmount(totals.tax) });
    lines.push({ label: `Amount ex ${taxLabel}`, value: formatMoneyAmount(totals.exTax) });
    lines.push({
      label: `Total (${taxLabel} Incl.)`,
      value: formatMoneyAmount(totals.total),
      bold: true,
    });
  } else {
    lines.push({
      label: 'Total',
      value: formatMoneyAmount(totals.total),
      bold: true,
    });
  }
  return lines;
}

export function buildTotalsPdfLines(
  totals: InvoiceTotals,
  opts: { taxMode?: 'NONE' | 'INCLUSIVE' | 'EXCLUSIVE'; taxIncluded?: boolean; taxRate?: number; taxLabel?: string },
): [string, string][] {
  return buildTotalsDisplayLines(totals, opts).map((l) => [l.label.toUpperCase(), l.value]);
}
