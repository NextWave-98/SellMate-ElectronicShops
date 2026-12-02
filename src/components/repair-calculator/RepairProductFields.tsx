import { useEffect, useState } from 'react';
import useFetch from '../../hooks/useFetch';
import AsyncSearchSelect from '../common/AsyncSearchSelect';
import type { Master } from './types';
export interface RepairDetails { isPart: boolean; partType?: string; categoryId?: string; compatibleModelIds?: string[]; manufacturer?: string }
export default function RepairProductFields({ value, onChange, disabled }: { value: RepairDetails; onChange: (value: RepairDetails) => void; disabled?: boolean }) {
  const { fetchData } = useFetch();
  const [directory, setDirectory] = useState<{ brands: Master[]; models: Master[] }>({ brands: [], models: [] });
  useEffect(() => { if (value.isPart) void fetchData<typeof directory>({ endpoint: '/organization-brands', silent: true, noRedirect: true }).then(r => { if (r?.data) setDirectory(r.data); }); }, [fetchData, value.isPart]);
  return <div className="col-span-full space-y-3 rounded-xl border p-4">
    <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" disabled={disabled} checked={value.isPart && !disabled} onChange={e => onChange({ ...value, isPart: e.target.checked })} />Use this inventory product as a repair part</label>
    {value.isPart && !disabled && <>
      <p className="text-xs text-gray-600">Brand/model above identify the device this part fits. Select the product Category above once; repair pricing uses that same category automatically. Stock is received, transferred and issued using this product.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">Part type<select className="rounded border p-2" value={value.partType ?? 'OTHER'} onChange={e => onChange({ ...value, partType: e.target.value })}>{['SCREEN','BATTERY','CHARGER','CHARGING_PORT','HEADPHONE_JACK','FLEX_CABLE','CAMERA','BACK_COVER','SPEAKER','MICROPHONE','BUTTON','MOTHERBOARD','RAM','STORAGE','OTHER'].map(v => <option key={v} value={v}>{v.replaceAll('_',' ')}</option>)}</select></label>
        <label className="grid gap-1 text-sm">Part manufacturer (optional)<input className="rounded border p-2" value={value.manufacturer ?? ''} maxLength={120} onChange={e => onChange({ ...value, manufacturer: e.target.value })} placeholder="For aftermarket parts" /></label>
      </div>
      <label className="grid gap-1 text-sm">Other compatible device models (optional)
        <AsyncSearchSelect<Master> value={null} onSelect={m => { if (m && !value.compatibleModelIds?.includes(m.id)) onChange({ ...value, compatibleModelIds: [...value.compatibleModelIds ?? [], m.id] }); }}
          fetcher={async q => directory.models.filter(m => m.active && !value.compatibleModelIds?.includes(m.id) && `${directory.brands.find(b => b.id === m.brandId)?.name} ${m.name}`.toLowerCase().includes(q.toLowerCase()))} getOptionKey={m => m.id} getOptionLabel={m => `${directory.brands.find(b => b.id === m.brandId)?.name ?? ''} · ${m.name}`} placeholder="Add another compatible model…" />
      </label>
      <div className="flex flex-wrap gap-2">{value.compatibleModelIds?.map(id => <button type="button" className="rounded border px-2 py-1 text-sm" key={id} onClick={() => onChange({ ...value, compatibleModelIds: value.compatibleModelIds?.filter(x => x !== id) })}>{directory.models.find(m => m.id === id)?.name ?? 'Existing model'} ×</button>)}</div>
    </>}
  </div>;
}
