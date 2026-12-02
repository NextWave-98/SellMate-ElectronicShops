/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from "react";
import {
  CheckCircle,
  Receipt,
  Printer,
  Calendar,
  Hash,
  Download,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { OrderData } from "./PaymentModal";
import { formatDateTime } from "../../../utils/dateUtils";
import useSales from "../../../hooks/useSales";
import { formatCurrency } from "../../../utils/currency";
import {
  computeSequentialPercentDiscount,
  formatDiscountPercentLabel,
} from "../../../utils/posBillDiscount";
import PrintOptionsModal from "./PrintOptionsModal";
import CashDrawerOpenOverlay from "./CashDrawerOpenOverlay";
import { usePOSSettings } from "../../../hooks/usePOSSettings";
import toast from "react-hot-toast";

interface BillModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderData: OrderData | null;
  responseData: any;
}

const BillModal: React.FC<BillModalProps> = ({
  isOpen,
  onClose,
  orderData,
  responseData,
}) => {
  const { downloadInvoice, silentPrintInvoice } = useSales();
  const { getSettings } = usePOSSettings();
  const posSettings = getSettings();
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [showCashDrawer, setShowCashDrawer] = useState(false);

  // Show cash drawer overlay when this is a cash payment
  useEffect(() => {
    if (
      isOpen &&
      orderData?.payment?.method === "cash" &&
      posSettings.autoCashDrawer
    ) {
      setShowCashDrawer(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen || !orderData || !orderData.payment) return null;

  const handleDownloadPDF = () => {
    downloadInvoice(responseData.saleId, { format: "a4" });
  };

  const calculateSubtotal = () => {
    return orderData.items.reduce(
      (total, item) => total + item.price * item.quantity,
      0,
    );
  };

  const calculateDiscountAmount = () => {
    return orderData.discount || 0;
  };

  const calculateChange = () => {
    if (orderData.payment.method === "cash" && orderData.payment.cashReceived) {
      return orderData.payment.cashReceived - orderData.payment.totalAmount;
    }
    return 0;
  };

  const formatDate = (dateString: string) => {
    return formatDateTime(dateString);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-4xl p-0  ">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 no-print">
            <div className="flex items-center gap-3">
              <div className="bg-green-50 p-2 rounded-lg">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <DialogTitle className="text-2xl font-bold text-gray-900">
                Payment Successful
              </DialogTitle>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 no-print">
            <div className="space-y-6">
              {/* Success Message */}
              <div className="flex flex-col items-center justify-center">
                <div className="bg-green-50 p-6 rounded-full mb-4">
                  <CheckCircle className="w-15 h-15 text-green-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Payment Successful!
                </h3>
                <p className="text-gray-600 mb-2">
                  Transaction completed successfully
                </p>
              </div>

              {/* Invoice Summary */}
              <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Invoice Summary
                  </h3>
                  <Receipt className="w-5 h-5 text-gray-500" />
                </div>

                {/* Bill Details */}
                <div className="mb-4 p-4 bg-white rounded-lg border border-gray-200">
                  <h4 className="text-sm font-semibold text-gray-700 mb-3">
                    Bill Information
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2">
                      <Hash className="w-4 h-4 text-gray-500" />
                      <div>
                        <p className="text-xs text-gray-500">Bill Number</p>
                        <p className="text-sm font-medium text-gray-900">
                          {responseData?.saleNumber ||
                            responseData?.saleId ||
                            "N/A"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-500" />
                      <div>
                        <p className="text-xs text-gray-500">Date & Time</p>
                        <p className="text-sm font-medium text-gray-900">
                          {formatDate(orderData.timestamp)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Items List */}
                {orderData.items && orderData.items.length > 0 && (
                  <div className="mb-4 p-4 bg-white rounded-lg border border-gray-200">
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">
                      Items Purchased
                    </h4>
                    <div className="space-y-2">
                      {orderData.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-sm"
                        >
                          <div className="flex-1 min-w-0 pr-2">
                            <span className="text-gray-900 font-medium truncate block">
                              {(item as any).isFreeItem ? (
                                <span className="mr-1 inline-flex items-center rounded bg-emerald-100 text-emerald-800 px-1 py-0.5 text-[10px] font-bold">
                                  FREE
                                </span>
                              ) : null}
                              {item.name}
                            </span>
                            <span className="text-xs text-gray-500">
                              {(item as any).isFreeItem
                                ? (() => {
                                    const offerName =
                                      (item as any).freeOfferName ||
                                      (item as any).freeOffer?.name;
                                    const buyQty =
                                      (item as any).freeOfferBuyQty ??
                                      (item as any).freeOffer?.buyQuantity;
                                    const freeQty =
                                      (item as any).freeOfferFreeQty ??
                                      (item as any).freeOffer?.freeQuantity;
                                    const ratio =
                                      buyQty != null && freeQty != null
                                        ? ` · Buy ${buyQty} Get ${freeQty}`
                                        : "";
                                    return offerName
                                      ? `${offerName}${ratio} · Qty ${item.quantity}`
                                      : `Free offer · Qty ${item.quantity}`;
                                  })()
                                : `${formatCurrency(item.price)} × ${item.quantity}`}
                            </span>
                          </div>
                          <span className="font-semibold text-gray-900 whitespace-nowrap">
                            {(item as any).isFreeItem
                              ? formatCurrency(0)
                              : formatCurrency(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                    {orderData.items.some((item) => (item as any).isFreeItem) ? (
                      <div className="mt-3 pt-3 border-t border-dashed border-emerald-200 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                          Free Offer
                        </p>
                        {Array.from(
                          orderData.items
                            .filter((item) => (item as any).isFreeItem)
                            .reduce((map, item) => {
                              const key =
                                String((item as any).freeOfferId || "") ||
                                String((item as any).freeOfferName || "free");
                              if (!map.has(key)) {
                                map.set(key, {
                                  name:
                                    (item as any).freeOfferName ||
                                    (item as any).freeOffer?.name ||
                                    "Free Offer",
                                  buyQty:
                                    (item as any).freeOfferBuyQty ??
                                    (item as any).freeOffer?.buyQuantity,
                                  freeQty:
                                    (item as any).freeOfferFreeQty ??
                                    (item as any).freeOffer?.freeQuantity,
                                  lines: [] as string[],
                                });
                              }
                              const bucket = map.get(key)!;
                              bucket.lines.push(
                                `${item.name} x${item.quantity}`,
                              );
                              return map;
                            }, new Map<string, { name: string; buyQty?: number; freeQty?: number; lines: string[] }>()),
                        ).map(([key, bucket]) => (
                          <div key={key} className="text-xs text-emerald-800">
                            <p className="font-medium">
                              {bucket.name}
                              {bucket.buyQty != null && bucket.freeQty != null
                                ? ` (Buy ${bucket.buyQty} Get ${bucket.freeQty})`
                                : ""}
                            </p>
                            <p className="text-emerald-700">
                              Free: {bucket.lines.join(", ")}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                )}

                {/* Payment Details */}
                <div className="border-t border-gray-300 pt-4">
                  <div className="space-y-2">
                    {/* Subtotal */}
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Subtotal</span>
                      <span className="font-medium text-gray-900">
                        {formatCurrency(calculateSubtotal())}
                      </span>
                    </div>

                    {/* Discount  multi-discount shows each % line (sequential amounts) */}
                    {(() => {
                      const amount = parseFloat(String(orderData.discount || 0));
                      if (amount <= 0) {
                        return (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-600">Discount</span>
                            <span className="font-medium text-gray-900">
                              {formatCurrency(0)}
                            </span>
                          </div>
                        );
                      }
                      const sale = (responseData?.sale || responseData || {}) as Record<
                        string,
                        unknown
                      >;
                      const p1 = Number(sale.discountPercent1 ?? sale.discount_percent_1);
                      const p2 = Number(sale.discountPercent2 ?? sale.discount_percent_2);
                      const hasMulti =
                        (Number.isFinite(p1) && p1 > 0) || (Number.isFinite(p2) && p2 > 0);
                      if (hasMulti) {
                        const seq = computeSequentialPercentDiscount(
                          calculateSubtotal(),
                          p1,
                          p2,
                        );
                        return (
                          <>
                            {seq.amount1 > 0 && (
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-600">
                                  Disc. 1 ({formatDiscountPercentLabel(seq.percent1)}%)
                                </span>
                                <span className="font-medium text-red-600">
                                  -{formatCurrency(seq.amount1)}
                                </span>
                              </div>
                            )}
                            {seq.amount2 > 0 && (
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-600">
                                  Disc. 2 ({formatDiscountPercentLabel(seq.percent2)}%)
                                </span>
                                <span className="font-medium text-red-600">
                                  -{formatCurrency(seq.amount2)}
                                </span>
                              </div>
                            )}
                          </>
                        );
                      }
                      return (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600">
                            Discount
                            {orderData.discountType === "PERCENTAGE"
                              ? ` (${((amount / calculateSubtotal()) * 100 || 0).toFixed(2)}%)`
                              : ""}
                          </span>
                          <span className="font-medium text-red-600">
                            -{formatCurrency(calculateDiscountAmount())}
                          </span>
                        </div>
                      );
                    })()}

                    {/* Payment Method */}
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Payment Method</span>
                      <span className="font-medium text-gray-900 capitalize">
                        {orderData.payment.method}
                      </span>
                    </div>

                    {/* Reference Number */}
                    {(responseData?.referenceNumber ||
                      responseData?.reference ||
                      responseData?.payments?.[0]?.reference) && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Reference #</span>
                        <span className="font-medium text-gray-900 font-mono">
                          {responseData?.referenceNumber ||
                            responseData?.reference ||
                            responseData?.payments?.[0]?.reference}
                        </span>
                      </div>
                    )}

                    {orderData.payment.method === "cash" &&
                      orderData.payment.cashReceived && (
                        <>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-600">Cash Received</span>
                            <span className="font-medium text-gray-900">
                              {formatCurrency(orderData.payment.cashReceived)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-base font-semibold text-gray-900">
                              Change
                            </span>
                            <span className="text-2xl font-bold text-green-600">
                              {formatCurrency(calculateChange())}
                            </span>
                          </div>
                        </>
                      )}

                    <div className="h-px bg-gray-300 my-2"></div>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-semibold text-gray-900">
                        Total Paid
                      </span>
                      <span className="text-3xl font-bold text-orange-600">
                        {formatCurrency(orderData.payment.totalAmount)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-4">
                <Button
                  onClick={async () => {
                    if (posSettings.defaultPrinterId) {
                      try {
                        await silentPrintInvoice(responseData.saleId, {
                          format: posSettings.defaultFormat,
                        });
                        toast.success(
                          `Printed to default printer (${posSettings.defaultFormat})`,
                          { duration: 3000 },
                        );
                      } catch {
                        toast.error(
                          "Failed to print. Check printer connection.",
                        );
                      }
                    } else {
                      setIsPrintModalOpen(true);
                    }
                  }}
                  className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
                >
                  <Printer className="w-5 h-5" />
                  Print Default Receipt
                </Button>
                <Button
                  onClick={handleDownloadPDF}
                  className="flex-1 bg-purple-600 hover:bg-purple-700 text-white"
                >
                  <Download className="w-5 h-5" />
                  Download A4 Invoice
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Cash Drawer Opening Overlay */}
      <CashDrawerOpenOverlay
        visible={showCashDrawer}
        onDone={() => setShowCashDrawer(false)}
      />

      {/* Print Options Modal */}
      {responseData?.saleId && (
        <PrintOptionsModal
          isOpen={isPrintModalOpen}
          onClose={() => setIsPrintModalOpen(false)}
          saleId={responseData.saleId}
          defaultPrinterId={posSettings.defaultPrinterId}
          defaultFormat={posSettings.defaultFormat}
        />
      )}
    </>
  );
};

export default BillModal;
