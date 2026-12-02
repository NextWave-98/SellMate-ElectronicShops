import { useEffect, useState } from 'react';
import { matchesNameSearch } from '@/utils/nameSearch';
import { TrendingUp, TrendingDown, RefreshCw, PackageX, History, Calendar, Search, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import LoadingSpinner from '../../common/LoadingSpinner';
import VoucherFormatModal, { type VoucherPaperFormat } from '@/components/common/VoucherFormatModal';
import { printVoucherHtml } from '@/utils/printVoucherHtml';
import { useInventory } from '../../../hooks/useInventory';

interface StockMovement {
  id: string;
  productId: string;
  movementType: string;
  quantity: number;
  quantityBefore?: number;
  quantityAfter?: number;
  referenceId?: string | null;
  referenceType?: string | null;
  referenceNumber?: string | null;
  notes?: string;
  createdAt?: string | null;
  product?: {
    name: string;
    productCode: string;
    sku: string;
  };
}

interface StockMovementsModalProps {
  isOpen: boolean;
  onClose: () => void;
  productId?: string;
  branchId?: string;
  onLoadMovements: (productId?: string, branchId?: string) => Promise<{ data: StockMovement[] }>;
}

export default function StockMovementsModal({
  isOpen,
  onClose,
  productId,
  branchId,
  onLoadMovements,
}: StockMovementsModalProps) {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<string>('');
  const [searchProduct, setSearchProduct] = useState('');
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [printMovementIds, setPrintMovementIds] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const inventoryHook = useInventory();

  useEffect(() => {
    if (isOpen) {
      loadMovements();
      setSelectedIds(new Set());
      setFilter('');
      setSearchProduct('');
    } else {
      setIsPrintOpen(false);
      setPrintMovementIds([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, productId, branchId]);

  const loadMovements = async () => {
    setLoading(true);
    try {
      const response = await onLoadMovements(productId, branchId);
      if (response?.data) {
        setMovements(response.data);
      }
    } catch (error) {
      console.error('Failed to load movements:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const getMovementIcon = (type: string) => {
    switch (type) {
      case 'PURCHASE':
      case 'TRANSFER_IN':
      case 'ADJUSTMENT_IN':
      case 'RETURN_FROM_CUSTOMER':
      case 'FOUND':
      case 'RELEASE':
        return <TrendingUp className="w-5 h-5 text-green-600" />;
      case 'SALES':
      case 'TRANSFER_OUT':
      case 'ADJUSTMENT_OUT':
      case 'RETURN_TO_SUPPLIER':
      case 'USAGE':
      case 'RESERVATION':
        return <TrendingDown className="w-5 h-5 text-red-600" />;
      case 'DAMAGED':
      case 'EXPIRED':
      case 'STOLEN':
      case 'WRITE_OFF':
        return <PackageX className="w-5 h-5 text-orange-600" />;
      default:
        return <History className="w-5 h-5 text-gray-600" />;
    }
  };

  const getMovementColor = (type: string) => {
    switch (type) {
      case 'PURCHASE':
      case 'TRANSFER_IN':
      case 'ADJUSTMENT_IN':
      case 'RETURN_FROM_CUSTOMER':
      case 'FOUND':
      case 'RELEASE':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'SALES':
      case 'TRANSFER_OUT':
      case 'ADJUSTMENT_OUT':
      case 'RETURN_TO_SUPPLIER':
      case 'USAGE':
      case 'RESERVATION':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'DAMAGED':
      case 'EXPIRED':
      case 'STOLEN':
      case 'WRITE_OFF':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return 'Date unavailable';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Date unavailable';
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getReferenceLabel = (referenceType?: string | null): string => {
    switch (referenceType) {
      case 'SALE': return 'Sale';
      case 'RETURN': return 'Return';
      case 'GOODS_RECEIPT': return 'GRN';
      case 'PURCHASE_ORDER': return 'PO';
      case 'TRANSFER':
      case 'STOCK_TRANSFER': return 'Transfer';
      case 'ADJUSTMENT': return 'Adjustment';
      case 'STOCK_RELEASE': return 'Release';
      case 'SALE_REFUND': return 'Refund';
      case 'JOB_SHEET': return 'Job Sheet';
      default: return referenceType?.replace(/_/g, ' ') || 'Ref';
    }
  };

  const filteredMovements = movements.filter((movement) => {
    const matchesType = !filter || movement.movementType === filter;
    const matchesProduct = !searchProduct.trim() ||
      matchesNameSearch(movement.product?.name, searchProduct) ||
      movement.product?.productCode?.toLowerCase().includes(searchProduct.toLowerCase()) ||
      movement.product?.sku?.toLowerCase().includes(searchProduct.toLowerCase());
    return matchesType && matchesProduct;
  });

  const movementTypes = Array.from(new Set(movements.map((m) => m.movementType)));
  const allFilteredSelected =
    filteredMovements.length > 0 && filteredMovements.every((m) => selectedIds.has(m.id));

  const toggleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(filteredMovements.map((m) => m.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const toggleSelectOne = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const openPrint = (ids: string[]) => {
    setPrintMovementIds(ids);
    setIsPrintOpen(true);
  };

  return (
    <>
      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          // Keep history open while format picker is showing (portal is "outside" Radix)
          if (!open && isPrintOpen) return;
          if (!open) onClose();
        }}
      >
        <DialogContent
          className="max-w-4xl max-h-[90vh]"
          onPointerDownOutside={(event) => {
            if (isPrintOpen) event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (isPrintOpen) event.preventDefault();
          }}
          onEscapeKeyDown={(event) => {
            if (isPrintOpen) event.preventDefault();
          }}
        >
          <DialogHeader>
            <div className="flex items-center gap-3">
              <History className="w-6 h-6 text-indigo-600" />
              <DialogTitle>Stock Movement History</DialogTitle>
            </div>
          </DialogHeader>

          <div className="px-6 py-4">
            <div className="mb-4 flex flex-col gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchProduct}
                  onChange={(e) => setSearchProduct(e.target.value)}
                  placeholder="Search by product name, code or SKU..."
                  className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-orange/30 focus:border-transparent text-sm"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-orange/30 focus:border-transparent"
                  >
                    <option value="">All Movements</option>
                    {movementTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={loadMovements}
                    disabled={loading}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedIds.size > 0) {
                        openPrint(Array.from(selectedIds));
                      } else {
                        openPrint([]);
                      }
                    }}
                    disabled={loading || filteredMovements.length === 0}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                  >
                    <Printer className="w-4 h-4 mr-2" />
                    {selectedIds.size > 0
                      ? `Print Bill (${selectedIds.size})`
                      : 'Print Bill'}
                  </button>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  {filteredMovements.length > 0 && (
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={allFilteredSelected}
                        onCheckedChange={(checked) => toggleSelectAll(!!checked)}
                      />
                      Select all
                    </label>
                  )}
                  <span>
                    {filteredMovements.length} movement{filteredMovements.length !== 1 ? 's' : ''}
                    {selectedIds.size > 0 ? ` · ${selectedIds.size} selected` : ''}
                  </span>
                </div>
              </div>
            </div>

            <div className="max-h-[500px] overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <LoadingSpinner size="lg" />
                </div>
              ) : filteredMovements.length === 0 ? (
                <div className="text-center py-12">
                  <History className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600">No stock movements found</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredMovements.map((movement) => (
                    <div
                      key={movement.id}
                      className={`bg-white border rounded-lg p-4 hover:shadow-md transition-shadow ${
                        selectedIds.has(movement.id)
                          ? 'border-indigo-300 ring-1 ring-indigo-200'
                          : 'border-gray-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <Checkbox
                            checked={selectedIds.has(movement.id)}
                            onCheckedChange={(checked) =>
                              toggleSelectOne(movement.id, !!checked)
                            }
                            className="mt-1"
                          />
                          <div className="mt-1">{getMovementIcon(movement.movementType)}</div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getMovementColor(
                                  movement.movementType
                                )}`}
                              >
                                {movement.movementType.replace(/_/g, ' ')}
                              </span>
                              <span className="text-sm font-medium text-gray-900">
                                {movement.product?.name || 'Unknown Product'}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 mb-1">
                              {movement.product?.productCode || 'N/A'} | {movement.product?.sku || 'N/A'}
                            </p>
                            {(movement.quantityBefore !== undefined && movement.quantityAfter !== undefined) && (
                              <p className="text-xs text-gray-500">
                                {movement.quantityBefore} → {movement.quantityAfter} units
                              </p>
                            )}
                            {movement.referenceNumber && (
                              <p className="text-xs font-medium text-indigo-600 mt-1">
                                {getReferenceLabel(movement.referenceType)}: {movement.referenceNumber}
                              </p>
                            )}
                            {movement.notes && (
                              <p className="text-sm text-gray-500 italic mt-1">{movement.notes}</p>
                            )}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div
                            className={`text-lg font-bold ${
                              ['PURCHASE', 'TRANSFER_IN', 'ADJUSTMENT_IN', 'RETURN_FROM_CUSTOMER', 'FOUND', 'RELEASE'].includes(movement.movementType)
                                ? 'text-green-600'
                                : 'text-red-600'
                            }`}
                          >
                            {['PURCHASE', 'TRANSFER_IN', 'ADJUSTMENT_IN', 'RETURN_FROM_CUSTOMER', 'FOUND', 'RELEASE'].includes(movement.movementType)
                              ? '+'
                              : '-'}
                            {Math.abs(movement.quantity)}
                          </div>
                          <div className="flex items-center justify-end text-xs text-gray-500 mt-1">
                            <Calendar className="w-3 h-3 mr-1" />
                            {formatDate(movement.createdAt)}
                          </div>
                          <button
                            type="button"
                            onClick={() => openPrint([movement.id])}
                            className="mt-2 inline-flex items-center rounded-md border border-gray-200 px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                          >
                            <Printer className="mr-1 h-3 w-3" />
                            Bill
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-gray-50 px-6 py-4 flex justify-end">
            <Button variant="outline" onClick={onClose}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>

      <VoucherFormatModal
        isOpen={isPrintOpen}
        onClose={() => setIsPrintOpen(false)}
        title="Print Stock Movement Bill"
        onConfirm={async (format: VoucherPaperFormat) => {
          const html = await inventoryHook.fetchStockMovementsReceiptHtml(
            printMovementIds.length === 1
              ? { movementId: printMovementIds[0] }
              : printMovementIds.length > 1
                ? { movementIds: printMovementIds.join(',') }
                : {
                    productId: productId || undefined,
                    locationId: branchId || undefined,
                    movementTypes: filter || undefined,
                  },
            format,
          );
          if (!html) {
            toast.error('Could not load stock movement bill');
            return;
          }
          if (html.includes('No stock movements found') || html.includes('No movements')) {
            toast.error('No stock movements found for the selection');
            return;
          }
          printVoucherHtml(html, format);
          toast.success('Stock movement bill ready to print');
        }}
      />
    </>
  );
}
