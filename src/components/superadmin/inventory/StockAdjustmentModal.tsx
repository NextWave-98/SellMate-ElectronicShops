import { getCurrencyCode } from '@/utils/regionalRuntime';
import { formatMoneyAmount } from '@/utils/currency';
import { useState } from 'react';
import { TrendingUp, TrendingDown, RefreshCw, PackageX, RotateCcw } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { InventoryItem } from '../../../hooks/useInventory';
import toast from 'react-hot-toast';

interface StockAdjustmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: InventoryItem | null;
  onAdjust: (id: string, data: AdjustStockData) => Promise<void>;
}

interface AdjustStockData {
  quantity: number;
  movementType: 'IN' | 'OUT' | 'ADJUSTMENT' | 'RETURN' | 'DAMAGED';
  notes?: string;
  referenceId?: string;
  referenceType?: string;
}

export default function StockAdjustmentModal({
  isOpen,
  onClose,
  item,
  onAdjust,
}: StockAdjustmentModalProps) {
  const [movementType, setMovementType] = useState<'IN' | 'OUT' | 'ADJUSTMENT' | 'RETURN' | 'DAMAGED'>('IN');
  const [quantity, setQuantity] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen || !item) return null;

  const isReload = item.product?.isReload === true;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (movementType === 'ADJUSTMENT') {
      if (quantity < 0) {
        toast.error(isReload ? 'Balance cannot be negative' : 'Stock count cannot be negative');
        return;
      }
    } else if (quantity <= 0) {
      toast.error(isReload ? 'Please enter a valid amount' : 'Please enter a valid quantity');
      return;
    }

    setLoading(true);
    try {
      await onAdjust(item.id, {
        quantity,
        movementType,
        notes,
      });
      handleClose();
    } catch (error) {
      console.error('Failed to adjust stock:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setQuantity(0);
    setNotes('');
    setMovementType('IN');
    onClose();
  };

  const currentStock = item.quantity;
  const isAbsoluteAdjustment = movementType === 'ADJUSTMENT';
  const newStock = isAbsoluteAdjustment
    ? quantity
    : movementType === 'IN' || movementType === 'RETURN'
      ? currentStock + quantity
      : currentStock - quantity;

  const handleMovementTypeChange = (value: 'IN' | 'OUT' | 'ADJUSTMENT' | 'RETURN' | 'DAMAGED') => {
    setMovementType(value);
    if (value === 'ADJUSTMENT') {
      setQuantity(currentStock);
    } else if (movementType === 'ADJUSTMENT') {
      setQuantity(0);
    }
  };

  const movementOptions = [
    { value: 'IN', label: 'Stock In', icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-100' },
    { value: 'OUT', label: 'Stock Out', icon: TrendingDown, color: 'text-red-600', bg: 'bg-red-100' },
    { value: 'ADJUSTMENT', label: 'Adjustment', icon: RefreshCw, color: 'text-orange-600', bg: 'bg-orange-100' },
    { value: 'RETURN', label: 'Return', icon: RotateCcw, color: 'text-indigo-600', bg: 'bg-indigo-100' },
    { value: 'DAMAGED', label: 'Damaged', icon: PackageX, color: 'text-orange-600', bg: 'bg-orange-100' },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh]  ">
        <DialogHeader>
          <DialogTitle>Adjust Stock</DialogTitle>
        </DialogHeader>

          <form onSubmit={handleSubmit}>
            {/* Content */}
            <div className="px-6 py-4 space-y-6">
              {/* Product Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-900 mb-2">Product Information</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">Product Name</p>
                    <p className="font-medium text-gray-900">{item.product?.name}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Product Code</p>
                    <p className="font-medium text-gray-900">{item.product?.productCode}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">SKU</p>
                    <p className="font-medium text-gray-900">{item.product?.sku || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Page</p>
                    <p className="font-medium text-gray-900">{item.location?.name || item.branch?.name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">{isReload ? 'Current Balance' : 'Current Stock'}</p>
                    <p className="font-medium text-gray-900">
                      {isReload ? `${getCurrencyCode()} ${formatMoneyAmount(currentStock)}` : `${currentStock} units`}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">Available</p>
                    <p className="font-medium text-gray-900">
                      {isReload
                        ? `${getCurrencyCode()} ${formatMoneyAmount(Number(item.availableQuantity))}`
                        : `${item.availableQuantity} units`}
                    </p>
                  </div>
                </div>
              </div>

              {/* Movement Type Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Movement Type <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {movementOptions.map((option) => {
                    const Icon = option.icon;
                    const isSelected = movementType === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => handleMovementTypeChange(option.value as 'IN' | 'OUT' | 'ADJUSTMENT' | 'RETURN' | 'DAMAGED')}
                        className={`flex flex-col items-center p-4 rounded-lg border-2 transition-all ${
                          isSelected
                            ? `border-orange-400 ${option.bg}`
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <Icon className={`w-6 h-6 mb-2 ${isSelected ? option.color : 'text-gray-400'}`} />
                        <span className={`text-sm font-medium ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                          {option.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity Input */}
              <div>
                <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mb-2">
                  {isAbsoluteAdjustment
                    ? isReload
                      ? `New Balance (${getCurrencyCode()})`
                      : 'New Stock Count'
                    : isReload
                      ? `Amount (${getCurrencyCode()})`
                      : 'Quantity'}{' '}
                  <span className="text-red-500">*</span>
                </label>
                {isAbsoluteAdjustment && (
                  <p className="text-xs text-gray-500 mb-2">
                    {isReload
                      ? 'Enter the correct credit balance after a count. To remove credit only, use Stock Out instead.'
                      : 'Enter the correct total after a physical count. To remove units only, use Stock Out instead.'}
                  </p>
                )}
                <input
                  type="number"
                  id="quantity"
                  min={isAbsoluteAdjustment ? 0 : 1}
                  value={quantity === 0 && !isAbsoluteAdjustment ? '' : quantity}
                  onChange={(e) => setQuantity(Math.max(isAbsoluteAdjustment ? 0 : 0, parseInt(e.target.value, 10) || 0))}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-400 focus:border-transparent"
                  placeholder={
                    isAbsoluteAdjustment
                      ? `Current: ${currentStock}`
                      : isReload
                        ? `Enter amount in ${getCurrencyCode()}`
                        : 'Enter quantity'
                  }
                  required
                />
              </div>

              {/* Stock Preview */}
              {(quantity > 0 || isAbsoluteAdjustment) && (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">{isReload ? 'Current Balance' : 'Current Stock'}</p>
                      <p className="text-2xl font-bold text-gray-900">{currentStock}</p>
                    </div>
                    <div className="text-3xl text-gray-400">→</div>
                    <div>
                      <p className="text-sm text-gray-600">{isReload ? 'New Balance' : 'New Stock'}</p>
                      <p className={`text-2xl font-bold ${newStock >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {newStock}
                      </p>
                    </div>
                  </div>
                  {newStock < 0 && (
                    <p className="mt-2 text-sm text-red-600">
                      ⚠️ Warning: This adjustment will result in negative {isReload ? 'balance' : 'stock'}!
                    </p>
                  )}
                </div>
              )}

              {/* Notes */}
              <div>
                <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  id="notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-400 focus:border-transparent resize-none"
                  placeholder="Add notes about this adjustment..."
                />
              </div>
            </div>

            {/* Footer */}
            <div className="bg-gray-50 px-6 py-4 flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={handleClose} disabled={loading}>Cancel</Button>
              <Button
                type="submit"
                className="bg-orange-600 hover:bg-orange-700 text-white"
                disabled={
                  loading ||
                  (movementType === 'ADJUSTMENT' ? quantity < 0 : quantity <= 0) ||
                  (!isAbsoluteAdjustment && movementType !== 'IN' && movementType !== 'RETURN' && quantity > currentStock)
                }
              >
                {loading ? 'Processing...' : 'Adjust Stock'}
              </Button>
            </div>
          </form>
      </DialogContent>
    </Dialog>
  );
}
