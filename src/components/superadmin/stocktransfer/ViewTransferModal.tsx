import { getCurrencyCode } from '@/utils/regionalRuntime';
import { formatMoneyAmount } from '@/utils/currency';
import React, { useState } from 'react';
import { X, Package, MapPin, Calendar, User, FileText, CheckCircle, Clock, Truck, AlertCircle, Printer } from 'lucide-react';
import type { StockRelease } from '../../../types/stockTransfer.types';
import VoucherFormatModal, { type VoucherPaperFormat } from '@/components/common/VoucherFormatModal';
import { printVoucherHtml } from '@/utils/printVoucherHtml';
import {
  buildStockTransferBillHtml,
  resolveTransferLocation,
} from '@/utils/stockTransferBillHtml';
import toast from 'react-hot-toast';

interface ViewTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  transfer: StockRelease | null;
}

const ViewTransferModal: React.FC<ViewTransferModalProps> = ({
  isOpen,
  onClose,
  transfer,
}) => {
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  if (!isOpen || !transfer) return null;

  const from = resolveTransferLocation(
    transfer.fromLocation,
    (transfer as any).fromBranch,
  );
  const to = resolveTransferLocation(
    transfer.toLocation,
    (transfer as any).toBranch,
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'RELEASED':
      case 'IN_TRANSIT':
        return 'bg-orange-100 text-orange-800';
      case 'APPROVED':
        return 'bg-purple-100 text-purple-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle size={20} className="text-green-600" />;
      case 'RELEASED':
      case 'IN_TRANSIT':
        return <Truck size={20} className="text-orange-600" />;
      case 'APPROVED':
        return <CheckCircle size={20} className="text-purple-600" />;
      case 'PENDING':
        return <Clock size={20} className="text-yellow-600" />;
      case 'CANCELLED':
        return <AlertCircle size={20} className="text-red-600" />;
      default:
        return <Package size={20} className="text-gray-600" />;
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const totalQuantity = transfer.items?.reduce((sum, item) => sum + Number(item.quantity ?? item.requestedQuantity ?? 0), 0) || 0;

  const handlePrint = async (format: VoucherPaperFormat) => {
    const html = buildStockTransferBillHtml(transfer as any, format);
    if (!html.includes('STOCK TRANSFER BILL')) {
      toast.error('Could not build transfer bill');
      return;
    }
    printVoucherHtml(html, format);
    toast.success('Stock transfer bill ready to print');
  };

  return (
    <>
      <div className="glass-modal-overlay">
        <div
          className="glass-modal-panel max-w-4xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b">
            <div className="flex items-center gap-3">
              <Package className="text-orange-600" size={28} />
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Transfer Details</h2>
                <p className="text-sm text-gray-500">Release #{transfer.releaseNumber}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 transition-colors"
              type="button"
            >
              <X size={24} />
            </button>
          </div>

          {/* Content */}
          <div className="glass-modal-scroll px-6">
            {/* Status Badge */}
            <div className="mb-6">
              <div className="flex items-center gap-3">
                {getStatusIcon(transfer.status)}
                <span className={`px-4 py-2 rounded-full text-sm font-semibold ${getStatusColor(transfer.status)}`}>
                  {transfer.status.replace('_', ' ')}
                </span>
              </div>
            </div>

            {/* Transfer Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Source */}
              <div className="bg-orange-50 border border-orange-100 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <MapPin className="text-orange-600" size={20} />
                  <h3 className="font-semibold text-gray-800">From</h3>
                </div>
                <p className="text-gray-900 font-medium">{from.name}</p>
                {from.code ? <p className="text-sm text-gray-500">{from.code}</p> : null}
                {from.address ? <p className="text-sm text-gray-500">{from.address}</p> : null}
              </div>

              {/* Destination */}
              <div className="bg-green-50 border border-green-100 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <MapPin className="text-green-600" size={20} />
                  <h3 className="font-semibold text-gray-800">To</h3>
                </div>
                <p className="text-gray-900 font-medium">{to.name}</p>
                {to.code ? <p className="text-sm text-gray-500">{to.code}</p> : null}
                {to.address ? <p className="text-sm text-gray-500">{to.address}</p> : null}
              </div>
            </div>

            <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              <span className="font-semibold">Route:</span> {from.name}
              {from.code ? ` (${from.code})` : ''} → {to.name}
              {to.code ? ` (${to.code})` : ''}
            </div>

            {/* Dates and User Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <Calendar className="text-gray-600" size={20} />
                <div>
                  <p className="text-xs text-gray-500">Created</p>
                  <p className="text-sm font-medium text-gray-900">
                    {formatDate(transfer.createdAt)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <User className="text-gray-600" size={20} />
                <div>
                  <p className="text-xs text-gray-500">Created By</p>
                  <p className="text-sm font-medium text-gray-900">
                    {transfer.createdBy?.name || 'N/A'}
                  </p>
                </div>
              </div>

              {transfer.approvedAt && (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Calendar className="text-purple-600" size={20} />
                  <div>
                    <p className="text-xs text-gray-500">Approved</p>
                    <p className="text-sm font-medium text-gray-900">
                      {formatDate(transfer.approvedAt)}
                    </p>
                  </div>
                </div>
              )}

              {transfer.approvedBy && (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <User className="text-purple-600" size={20} />
                  <div>
                    <p className="text-xs text-gray-500">Approved By</p>
                    <p className="text-sm font-medium text-gray-900">
                      {transfer.approvedBy.name}
                    </p>
                  </div>
                </div>
              )}

              {transfer.releasedAt && (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Calendar className="text-orange-600" size={20} />
                  <div>
                    <p className="text-xs text-gray-500">Released</p>
                    <p className="text-sm font-medium text-gray-900">
                      {formatDate(transfer.releasedAt)}
                    </p>
                  </div>
                </div>
              )}

              {transfer.receivedAt && (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Calendar className="text-green-600" size={20} />
                  <div>
                    <p className="text-xs text-gray-500">Received</p>
                    <p className="text-sm font-medium text-gray-900">
                      {formatDate(transfer.receivedAt)}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Transfer Items */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Transfer Items ({transfer.items?.length || 0} products, {totalQuantity} total units)
              </h3>
              <div className="border border-gray-200 rounded-lg overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Product
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        SKU
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Quantity
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Unit Price
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {transfer.items?.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                          {item.product?.name ?? item.productId}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">{item.product?.sku ?? ""}</td>
                        <td className="px-4 py-3 text-sm text-gray-900 text-right">
                          {item.quantity ?? item.requestedQuantity}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900 text-right">
                          {getCurrencyCode()} {formatMoneyAmount(Number(item.unitCost ?? item.unitPrice ?? 0))}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900 font-medium text-right">
                          {getCurrencyCode()}{' '}
                          {formatMoneyAmount(
                            item.totalCost ??
                            Number(item.unitCost ?? item.unitPrice ?? 0) * Number(item.quantity ?? item.requestedQuantity ?? 0),
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-50">
                    <tr>
                      <td colSpan={2} className="px-4 py-3 text-sm font-semibold text-gray-900">
                        Total
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-right">
                        {totalQuantity}
                      </td>
                      <td></td>
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-right">
                        {getCurrencyCode()}{' '}
                        {formatMoneyAmount(
                          (transfer as any).totalCost ??
                          transfer.items?.reduce(
                            (sum, item) =>
                              sum +
                              Number(
                                item.totalCost ??
                                Number(item.unitCost ?? item.unitPrice ?? 0) * Number(item.quantity ?? item.requestedQuantity ?? 0),
                              ),
                            0,
                          ) ?? 0,
                        )}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Notes */}
            {transfer.notes && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <FileText className="text-orange-600 flex-shrink-0 mt-0.5" size={20} />
                  <div>
                    <h4 className="font-semibold text-gray-800 mb-1">Notes</h4>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{transfer.notes}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 p-6 border-t bg-gray-50">
            <button
              type="button"
              onClick={() => setIsPrintOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-white transition-colors"
            >
              <Printer size={18} />
              Print Bill
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      <VoucherFormatModal
        isOpen={isPrintOpen}
        onClose={() => setIsPrintOpen(false)}
        title="Print Stock Transfer Bill"
        label={`${from.name} → ${to.name}`}
        onConfirm={handlePrint}
      />
    </>
  );
};

export default ViewTransferModal;
