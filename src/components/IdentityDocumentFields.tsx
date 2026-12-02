import useIdentityAccess from '../hooks/useIdentityAccess';
export interface IdentityDocument { type: 'NATIONAL_ID' | 'PASSPORT' | 'DRIVING_LICENSE' | 'OTHER'; issuingCountry: string; number: string; retentionUntil?: string }
export default function IdentityDocumentFields({ value, onChange }: {
  value: IdentityDocument | null; onChange: (value: IdentityDocument | null) => void;
}) {
  const { canManageIdentity } = useIdentityAccess();
  if (!canManageIdentity) return <p className="col-span-full text-xs text-gray-500">Identity details are restricted to authorized administrators.</p>;
  const cls = 'mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm';
  return <fieldset className="col-span-full space-y-2 rounded border p-3">
    <legend className="px-1 text-sm font-medium">Alternative identity document</legend>
    <p className="text-xs text-gray-500">Use this for a passport or a document issued outside Sri Lanka. Keep a Sri Lankan NIC in the NIC field.</p>
    <label className="block text-sm">Document type
      <select className={cls} value={value?.type || ''} onChange={(e) => onChange(e.target.value
        ? { type: e.target.value as IdentityDocument['type'], issuingCountry: value?.issuingCountry || '', number: value?.number || '' } : null)}>
        <option value="">None</option><option value="PASSPORT">Passport</option><option value="NATIONAL_ID">National ID</option>
        <option value="DRIVING_LICENSE">Driving licence</option><option value="OTHER">Other</option>
      </select>
    </label>
    {value && <div className="grid grid-cols-2 gap-3">
      <label className="text-sm">Issuing country code
        <input className={cls} required maxLength={2} pattern="[A-Za-z]{2}" placeholder="GB" value={value.issuingCountry}
          onChange={(e) => onChange({ ...value, issuingCountry: e.target.value.toUpperCase() })} />
      </label>
      <label className="text-sm">Document number
        <input className={cls} required maxLength={128} value={value.number} onChange={(e) => onChange({ ...value, number: e.target.value })} />
      </label>
      <label className="col-span-full text-sm">Retention until (optional)
        <input className={cls} type="date" value={value.retentionUntil?.slice(0, 10) || ''}
          onChange={(e) => onChange({ ...value, retentionUntil: e.target.value ? `${e.target.value}T23:59:59.999Z` : undefined })} />
      </label>
    </div>}
  </fieldset>;
}
