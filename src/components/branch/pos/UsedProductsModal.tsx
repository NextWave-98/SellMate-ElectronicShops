import { useState } from 'react';
import { X, Trash2 } from 'lucide-react';
import AsyncSearchSelect from '../../common/AsyncSearchSelect';
import { useInventory, type InventoryItem } from '../../../hooks/useInventory';

export interface UsedProductInput {
  productId: string;
  productName: string;
  quantityPerUnit: number;
  unitOfMeasure: string;
}

export default function UsedProductsModal({ productId, productName, quantity, locationId, required, value, onSave, onClose }: {
  productId: string; productName: string; quantity: number; locationId: string; required: boolean;
  value: UsedProductInput[]; onSave: (rows: UsedProductInput[]) => void; onClose: () => void;
}) {
  const { getAllInventory } = useInventory();
  const [rows, setRows] = useState(value);
  const [error, setError] = useState('');
  const search = async (search: string): Promise<InventoryItem[]> => {
    const response = await getAllInventory({ search, locationId, availableOnly: true, includeServices: false, itemType: 'products', limit: 30 });
    const data = response?.data as { inventory?: InventoryItem[] } | undefined;
    return (data?.inventory || []).filter(row => row.productId !== productId && !rows.some(used => used.productId === row.productId)
      && row.product?.isActive && !row.product.isService && !row.product.isMadeToOrder && !row.product.isReload && !row.product.trackSerials);
  };
  const save = () => {
    if (required && !rows.length) { setError('Select at least one used product.'); return; }
    if (rows.some(row => !Number.isFinite(row.quantityPerUnit) || row.quantityPerUnit <= 0 || Math.abs(row.quantityPerUnit * 1000 - Math.round(row.quantityPerUnit * 1000)) > 0.000001)) {
      setError('Enter a positive quantity with up to 3 decimal places.'); return;
    }
    onSave(rows);
  };
  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
    <section role="dialog" aria-modal="true" aria-labelledby="used-products-title" className="w-full max-w-xl rounded-2xl bg-white shadow-xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
      <header className="flex items-center justify-between p-5 border-b">
        <div><h2 id="used-products-title" className="font-semibold text-lg">Used products{required ? ' (required)' : ''}</h2><p className="text-sm text-gray-600">{productName} · Qty {quantity}</p></div>
        <button type="button" aria-label="Close used products" onClick={onClose}><X className="w-5 h-5" /></button>
      </header>
      <div className="p-5 space-y-4">
        <p className="text-sm text-gray-600">Enter the amount used for one sold unit. Stock usage scales with the sale quantity. These products and their costs stay off the customer bill.</p>
        <AsyncSearchSelect<InventoryItem> value={null} fetcher={search} getOptionKey={row => row.productId}
          getOptionLabel={row => row.product?.name || 'Product'} getOptionSublabel={row => `${row.availableQuantity} ${row.product?.unitOfMeasure || 'PCS'} available`}
          placeholder="Search ingredient / used product…" disabled={!locationId}
          onSelect={row => { if (!row?.product) return; setRows(prev => prev.some(item => item.productId === row.productId) ? prev : [...prev, { productId: row.productId, productName: row.product!.name,
            quantityPerUnit: 1, unitOfMeasure: row.product!.unitOfMeasure || 'PCS' }]); setError(''); }} />
        {!locationId && <p className="text-sm text-amber-700">Select a branch before choosing used products.</p>}
        {rows.map((row, index) => <div key={row.productId} className="rounded-xl border p-3 flex items-center gap-3">
          <div className="flex-1 min-w-0"><p className="font-medium text-sm">{row.productName}</p><p className="text-xs text-gray-500">Total usage: {Math.round(row.quantityPerUnit * quantity * 1000) / 1000} {row.unitOfMeasure}</p></div>
          <label className="text-xs text-gray-600">Per unit ({row.unitOfMeasure})<input aria-label={`Usage per unit for ${row.productName}`} type="number" min="0.001" step="0.001"
            value={row.quantityPerUnit || ''} onChange={e => setRows(prev => prev.map((item, i) => i === index ? { ...item, quantityPerUnit: Number(e.target.value) } : item))}
            className="block w-28 rounded-lg border px-2 py-2 text-sm mt-1" /></label>
          <button type="button" aria-label={`Remove ${row.productName}`} onClick={() => setRows(prev => prev.filter((_, i) => i !== index))} className="text-red-600"><Trash2 className="w-4 h-4" /></button>
        </div>)}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      </div>
      <footer className="p-5 border-t flex justify-end gap-2"><button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border">Cancel</button><button type="button" onClick={save} className="px-4 py-2 rounded-lg bg-orange-600 text-white">Save used products</button></footer>
    </section>
  </div>;
}
