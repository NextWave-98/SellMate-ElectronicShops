import { billedLineValues, returnedLineValue, returnedSaleQuantities } from "../../utils/saleRefundValue";
import { getCurrencyCode } from '@/utils/regionalRuntime';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from 'react';
import type { Sale } from '../../types/sales.types';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type RefundMethod = 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'CHEQUE' | 'MOBILE_MONEY';

interface RefundData {
  amount: number;
  reason: string;
  refundMethod: RefundMethod;
  items?: Array<{ productId: string; quantity: number; saleItemId?: string }>;
  processGatewayRefund?: boolean;
}

interface RefundSaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  sale: Sale | null;
  onConfirm: (saleId: string, refundData: RefundData) => Promise<void>;
  /** Loads the full sale (lines + earlier refunds) so remaining qty is known. */
  loadSaleDetails?: (saleId: string) => Promise<unknown>;
  /** When true, show the “Refund via PayHere” checkbox (org credentials configured). */
  payHereRefundAvailable?: boolean;
}

interface RefundLine {
  saleItemId: string;
  productId: string;
  name: string;
  sold: number;
  remaining: number;
  unit: number;
  billed: number;
  decimal: boolean;
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;

function unwrapSale(res: unknown): Record<string, unknown> | null {
  const r: any = res;
  const d = r?.data?.data ?? r?.data ?? r;
  return d?.sale ?? d ?? null;
}

function buildLines(raw: any): { lines: RefundLine[]; refunded: number } {
  const items: any[] = raw?.saleItems || raw?.items || [];
  const refunds: any[] = raw?.saleRefunds || raw?.refunds || [];
  const returnedByLine = returnedSaleQuantities(items, refunds);
  const refunded = refunds.reduce((sum, refund) => sum + Number(refund.amount || 0), 0);
  const values = billedLineValues(raw, items);
  const lines = items
    .filter((i) => i?.id && (i.productId || i.product?.id) && i.product?.isService !== true)
    .map((i) => {
      const sold = Number(i.quantity || 0);
      const subtotal = values[items.indexOf(i)];
      return {
        saleItemId: String(i.id),
        productId: String(i.productId || i.product?.id),
        name: String(i.productName || i.product?.name || 'Item'),
        sold,
        remaining: Math.max(0, round3(sold - (returnedByLine.get(i.id) || 0))),
        billed: subtotal,
        unit: sold > 0 ? subtotal / sold : Number(i.unitPrice || 0),
        decimal: !Number.isInteger(sold),
      };
    });
  return { lines, refunded };
}

function saleLooksPayHere(sale: Sale | null): boolean {
  if (!sale) return false;
  const ref = String((sale as any).paymentReference || '').trim();
  const notes = String((sale as any).notes || '');
  const channel = String((sale as any).saleChannel || '').toUpperCase();
  if (ref && (channel === 'WEBSITE' || channel === 'ONLINE' || /payhere|website order/i.test(notes))) {
    return true;
  }
  return Boolean(ref && String((sale as any).paymentMethod || '').toUpperCase() === 'CARD');
}

export default function RefundSaleModal({
  isOpen,
  onClose,
  sale,
  onConfirm,
  loadSaleDetails,
  payHereRefundAvailable = false,
}: RefundSaleModalProps) {
  const [amount, setAmount] = useState('');
  const [amountTouched, setAmountTouched] = useState(false);
  const [reason, setReason] = useState('');
  const [refundMethod, setRefundMethod] = useState<RefundMethod>('CASH');
  const [processGatewayRefund, setProcessGatewayRefund] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lines, setLines] = useState<RefundLine[]>([]);
  const [alreadyRefunded, setAlreadyRefunded] = useState(0);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [loadingLines, setLoadingLines] = useState(false);

  const showPayHere = payHereRefundAvailable && saleLooksPayHere(sale);

  useEffect(() => {
    if (!isOpen || !sale) return;
    let cancelled = false;
    setQty({});
    setAmount('');
    setAmountTouched(false);
    setProcessGatewayRefund(false);
    if (saleLooksPayHere(sale)) setRefundMethod('CARD');
    const initial = buildLines(sale);
    setLines(initial.lines);
    setAlreadyRefunded(initial.refunded);
    if (loadSaleDetails) {
      setLoadingLines(true);
      loadSaleDetails(sale.id)
        .then((res) => {
          const raw = unwrapSale(res);
          if (!cancelled && raw) {
            const built = buildLines(raw);
            if (built.lines.length > 0) setLines(built.lines);
            setAlreadyRefunded(built.refunded);
          }
        })
        .catch(() => undefined)
        .finally(() => !cancelled && setLoadingLines(false));
    }
    return () => {
      cancelled = true;
    };
  }, [isOpen, sale, loadSaleDetails]);

  const itemsValue = useMemo(
    () => lines.reduce((sum, l) => sum + returnedLineValue(l.billed, l.sold, qty[l.saleItemId] || 0, l.sold - l.remaining), 0),
    [lines, qty],
  );

  useEffect(() => {
    if (!amountTouched) setAmount(itemsValue > 0 ? itemsValue.toFixed(2) : '');
  }, [itemsValue, amountTouched]);

  if (!isOpen || !sale) return null;

  const maxAmount = Math.max(0, Number(sale.totalAmount || 0) - alreadyRefunded);
  const selected = lines.filter((l) => (qty[l.saleItemId] || 0) > 0);

  const returnEverything = () => {
    const next: Record<string, number> = {};
    for (const l of lines) if (l.remaining > 0) next[l.saleItemId] = l.remaining;
    setQty(next);
    setAmountTouched(false);
  };

  const handleConfirm = async () => {
    const refundAmount = Number(amount);
    if (!reason.trim() || !Number.isFinite(refundAmount) || refundAmount <= 0 || refundAmount > maxAmount + 0.009 || loadingLines) return;
    setLoading(true);
    try {
      await onConfirm(sale.id, {
        amount: refundAmount,
        reason: reason.trim(),
        refundMethod,
        processGatewayRefund: showPayHere && processGatewayRefund,
        // The selected units go back into stock. Before, this modal never sent
        // items, so an org-admin refund returned the money but not the stock.
        items: selected.map((l) => ({
          productId: l.productId,
          saleItemId: l.saleItemId,
          quantity: round3(qty[l.saleItemId] || 0),
        })),
      });
      setAmount('');
      setReason('');
      setRefundMethod('CASH');
      setProcessGatewayRefund(false);
      setQty({});
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const fmt = (n: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: getCurrencyCode() }).format(n);

  return (
    <Dialog open={isOpen && !!sale} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Process Refund</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-gray-500 mb-4">
          Invoice: <span className="font-medium text-gray-700">{sale.invoiceNumber}</span>
          {' · '}
          Refundable: <span className="font-medium text-gray-700">{fmt(maxAmount)}</span>
        </p>

        <div className="space-y-4 mb-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium text-gray-700">
                Items returned to stock
              </label>
              {lines.some((l) => l.remaining > 0) && (
                <button
                  type="button"
                  onClick={returnEverything}
                  className="text-xs font-medium text-orange-600 hover:underline"
                >
                  Return all items
                </button>
              )}
            </div>
            {loadingLines && lines.length === 0 ? (
              <p className="text-xs text-gray-500">Loading items...</p>
            ) : lines.length === 0 ? (
              <p className="text-xs text-gray-500">No stock items on this sale.</p>
            ) : (
              <ul className="max-h-48 overflow-y-auto divide-y border rounded-lg">
                {lines.map((l) => (
                  <li key={l.saleItemId} className="flex items-center gap-2 px-3 py-2 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-gray-800">{l.name}</p>
                      <p className="text-[11px] text-gray-500">
                        Sold {l.sold} · can return {l.remaining} · billed {fmt(l.unit)} each
                      </p>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={l.remaining}
                      step={l.decimal ? 0.001 : 1}
                      disabled={l.remaining <= 0}
                      value={qty[l.saleItemId] ?? 0}
                      onChange={(e) => {
                        const raw = Number(e.target.value) || 0;
                        const v = Math.max(0, Math.min(l.remaining, l.decimal ? round3(raw) : Math.floor(raw)));
                        setQty((prev) => ({ ...prev, [l.saleItemId]: v }));
                        setAmountTouched(false);
                      }}
                      className="w-20 px-2 py-1 text-sm border border-gray-200 rounded-md disabled:bg-gray-50"
                    />
                  </li>
                ))}
              </ul>
            )}
            {selected.length === 0 && lines.length > 0 && (
              <p className="text-xs text-amber-600 mt-1">
                No items selected: only money is refunded and stock does not change.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Refund Amount <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setAmountTouched(true);
              }}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              placeholder="Enter refund amount"
              min={0.01}
              max={maxAmount}
              step={0.01}
            />
            {Number(amount) > maxAmount + 0.009 && (
              <p className="text-xs text-red-500 mt-1">Refund amount cannot exceed the refundable total.</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Refund Method <span className="text-red-500">*</span>
            </label>
            <select
              value={refundMethod}
              onChange={(e) => setRefundMethod(e.target.value as RefundMethod)}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            >
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CHEQUE">Cheque</option>
              <option value="MOBILE_MONEY">Mobile Money</option>
            </select>
          </div>

          {showPayHere && (
            <label className="flex items-start gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={processGatewayRefund}
                onChange={(e) => {
                  setProcessGatewayRefund(e.target.checked);
                  if (e.target.checked) setRefundMethod('CARD');
                }}
              />
              <span>
                Refund via PayHere
                <span className="block text-xs text-gray-500">
                  Pushes money back to the customer’s card before recording the refund in SellMate.
                </span>
              </span>
            </label>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Reason <span className="text-red-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none"
              rows={3}
              placeholder="Enter reason for refund..."
            />
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
            onClick={handleConfirm}
            disabled={!reason.trim() || !amount || Number(amount) <= 0 || Number(amount) > maxAmount + 0.009 || loading || loadingLines}
          >
            {loading ? 'Processing...' : 'Process Refund'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
