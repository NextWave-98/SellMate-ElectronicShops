import { useCallback, useEffect, useState } from 'react';
import AsyncSearchSelect from './AsyncSearchSelect';
import useFetch from '../../hooks/useFetch';
import { usePermissions } from '../../hooks/usePermissions';
import type { Master } from '../repair-calculator/types';
import { useAuth } from '../../context/AuthContext';

/** Same organization directory in every product/device form; legacy text stays visible. */
export default function BrandModelFields({ brand, model, onChange }: { brand: string; model: string; onChange: (brand: string, model: string) => void }) {
  const { fetchData } = useFetch();
  const { hasPermission } = usePermissions();
  const { user } = useAuth();
  const [directory, setDirectory] = useState<{ brands: Master[]; models: Master[] }>({ brands: [], models: [] });
  const [adding, setAdding] = useState<'brands' | 'models' | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    const res = await fetchData<typeof directory>({ endpoint: '/organization-brands', silent: true, noRedirect: true });
    if (res?.data) setDirectory(res.data);
  }, [fetchData]);
  useEffect(() => { void load(); }, [load]);
  const same = (a: string, b: string) => a.trim().replace(/\s+/g, ' ').toLowerCase() === b.trim().replace(/\s+/g, ' ').toLowerCase();
  const selectedBrand = directory.brands.find(b => [b.name, ...b.aliases].some(n => same(n, brand)));
  const selectedModel = directory.models.find(m => m.brandId === selectedBrand?.id && [m.name, ...m.aliases].some(n => same(n, model)));
  const legacy = (value: string): Master | null => value ? { id: 'legacy', name: value, aliases: [], active: false } : null;
  const canCreate = ['ADMIN', 'SUPER_ADMIN'].includes(user?.role?.name ?? '') && hasPermission('products.update');
  async function create() {
    if (!adding || !name.trim() || (adding === 'models' && !selectedBrand)) return;
    setBusy(true); setError('');
    try {
      const res = await fetchData<Master>({ endpoint: `/organization-brands/${adding}`, method: 'POST', data: { name: name.trim(), aliases: [], active: true, ...(adding === 'models' ? { brandId: selectedBrand!.id } : {}) }, silent: true, noRedirect: true });
      if (res?.data) { await load(); onChange(adding === 'brands' ? res.data.name : brand, adding === 'models' ? res.data.name : ''); setAdding(null); setName(''); }
      else setError(res?.message ?? 'Could not save directory entry');
    } finally { setBusy(false); }
  }
  return <div className="col-span-full space-y-3">
    {!adding && <div className="grid gap-4 sm:grid-cols-2">
      <label className="grid gap-1 text-sm font-medium">Brand
        <AsyncSearchSelect<Master> name="product-brand" value={selectedBrand ?? legacy(brand)} onSelect={b => onChange(b?.name ?? '', '')} placeholder="Search or select brand…"
          fetcher={async q => directory.brands.filter(b => b.active && [b.name, ...b.aliases].some(n => n.toLowerCase().includes(q.toLowerCase())))} getOptionKey={b => b.id} getOptionLabel={b => b.name}
          footer={canCreate && <button type="button" className="p-2 text-orange-700" onClick={() => { setAdding('brands'); setName(''); }}>+ Add brand</button>} />
      </label>
      <label className="grid gap-1 text-sm font-medium">Model
        <AsyncSearchSelect<Master> key={selectedBrand?.id ?? brand} name="product-model" value={selectedModel ?? legacy(model)} disabled={!selectedBrand} onSelect={m => onChange(brand, m?.name ?? '')} placeholder="Search or select model…"
          fetcher={async q => directory.models.filter(m => m.active && m.brandId === selectedBrand?.id && [m.name, ...m.aliases].some(n => n.toLowerCase().includes(q.toLowerCase())))} getOptionKey={m => m.id} getOptionLabel={m => m.name}
          footer={canCreate && selectedBrand && <button type="button" className="p-2 text-orange-700" onClick={() => { setAdding('models'); setName(''); }}>+ Add model for {selectedBrand.name}</button>} />
      </label>
    </div>}
    {((brand && !selectedBrand) || (model && !selectedModel)) && <p className="text-xs text-amber-800">Existing text is preserved. Select a directory entry to connect this item to pricing rules.</p>}
    {adding && <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-white p-3">
      <label className="text-sm">New {adding === 'brands' ? 'brand' : 'model'}<input aria-label="New directory name" className="ml-2 rounded border px-2 py-1" value={name} onChange={e => setName(e.target.value)} maxLength={120} /></label>
      <button type="button" disabled={busy || !name.trim()} className="rounded bg-orange-600 px-3 py-1 text-white" onClick={() => void create()}>Save entry</button>
      <button type="button" onClick={() => setAdding(null)}>Cancel</button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>}
  </div>;
}
