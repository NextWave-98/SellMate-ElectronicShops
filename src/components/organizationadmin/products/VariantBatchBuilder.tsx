import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { ProductVariantType } from '../../../hooks/useProductVariantType';
import { buildVariantCombinations, variantCombinationKey } from '../../../utils/variantCombinations';

export interface VariantDraft {
  attrValues: Record<string, string>;
  initQty: string;
}

interface Props {
  types: ProductVariantType[];
  existingAttributes: Record<string, string>[];
  locations: { id: string; name: string; code?: string }[];
  defaultLocationId: string;
  onAdd: (drafts: VariantDraft[], locationId: string) => void;
}

const inputClass = 'w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400';
const MAX_COMBINATIONS = 200;

export default function VariantBatchBuilder({ types, existingAttributes, locations, defaultLocationId, onAdd }: Props) {
  const [sharedTypeId, setSharedTypeId] = useState(() =>
    (types.find(type => /colou?r/i.test(type.name)) ?? types[0])?.id ?? '',
  );
  const [values, setValues] = useState<Record<string, string[]>>({});
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({});
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [chosenLocationId, setChosenLocationId] = useState<string | null>(null);
  const locationId = chosenLocationId ?? defaultLocationId;
  const sharedType = types.length > 1 ? types.find(type => type.id === sharedTypeId) : undefined;
  const orderedTypes = sharedType ? [sharedType, ...types.filter(type => type.id !== sharedType.id)] : types;

  const attributes = orderedTypes.map(type => ({
    name: type.name,
    values: type.id === sharedType?.id ? (values[type.id] ?? []).slice(0, 1) : values[type.id] ?? [],
  }));
  const count = attributes.reduce((total, attribute) => total * attribute.values.length, 1);
  const combinations = count > 0 && count <= MAX_COMBINATIONS ? buildVariantCombinations(attributes) : [];
  const existingKeys = new Set(existingAttributes.map(variantCombinationKey));
  const newCombinations = combinations.filter(attrs => !existingKeys.has(variantCombinationKey(attrs)));
  const invalidQty = newCombinations.some(attrs => {
    const qty = Number(quantities[variantCombinationKey(attrs)] ?? '');
    return !Number.isFinite(qty) || qty < 0 || !Number.isInteger(qty);
  });
  const needsLocation = newCombinations.some(attrs => Number(quantities[variantCombinationKey(attrs)]) > 0);

  const toggleValue = (typeId: string, value: string) => {
    setValues(prev => {
      const current = prev[typeId] ?? [];
      return { ...prev, [typeId]: current.includes(value) ? current.filter(v => v !== value) : [...current, value] };
    });
  };

  const addCustomValues = (type: ProductVariantType) => {
    const incoming = (customInputs[type.id] ?? '').split(',').map(value => value.trim()).filter(Boolean);
    setValues(prev => {
      const next = [...(prev[type.id] ?? [])];
      incoming.forEach(value => {
        if (!next.some(current => current.toLowerCase() === value.toLowerCase())) next.push(value);
      });
      return { ...prev, [type.id]: next };
    });
    setCustomInputs(prev => ({ ...prev, [type.id]: '' }));
  };

  return (
    <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-4 space-y-4" aria-label="Add variants together" role="region">
      <div>
        <h3 className="text-sm font-semibold text-gray-800">Add variants together</h3>
        <p className="mt-1 text-xs text-gray-600">
          Choose a color once, then select all its sizes and enter stock for each. All variants belong to this product.
        </p>
      </div>

      {types.length > 1 && (
        <label className="block max-w-xs text-sm font-medium text-gray-700">
          Keep the same
          <select value={sharedTypeId} onChange={event => setSharedTypeId(event.target.value)} className={`${inputClass} mt-1`}>
            {types.map(type => <option key={type.id} value={type.id}>{type.displayName}</option>)}
          </select>
        </label>
      )}

      {sharedType && (
        <label className="block max-w-xs text-sm font-medium text-gray-700">
          {sharedType.displayName}
          {sharedType.options?.length ? (
            <select
              aria-label={sharedType.displayName}
              value={values[sharedType.id]?.[0] ?? ''}
              onChange={event => setValues(prev => ({ ...prev, [sharedType.id]: event.target.value ? [event.target.value] : [] }))}
              className={`${inputClass} mt-1`}
            >
              <option value="">Select {sharedType.displayName.toLowerCase()}</option>
              {sharedType.options.map(value => <option key={value} value={value}>{value}</option>)}
            </select>
          ) : (
            <input
              aria-label={sharedType.displayName}
              type={sharedType.inputType === 'number' ? 'number' : 'text'}
              value={values[sharedType.id]?.[0] ?? ''}
              onChange={event => setValues(prev => ({ ...prev, [sharedType.id]: event.target.value.trim() ? [event.target.value] : [] }))}
              className={`${inputClass} mt-1`}
            />
          )}
        </label>
      )}

      {types.filter(type => type.id !== sharedType?.id).map(type => {
        const selected = values[type.id] ?? [];
        const options = type.options?.length ? type.options : selected;
        return (
          <fieldset key={type.id} className="space-y-2">
            <legend className="text-sm font-medium text-gray-700">{type.displayName} — select multiple</legend>
            <div className="flex flex-wrap gap-2">
              {options.map(value => (
                <label key={value} className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${selected.includes(value) ? 'border-orange-400 bg-orange-100 text-orange-800' : 'border-gray-200 bg-white text-gray-700'}`}>
                  <input type="checkbox" checked={selected.includes(value)} onChange={() => toggleValue(type.id, value)} className="accent-orange-500" />
                  {value}
                </label>
              ))}
            </div>
            {!type.options?.length && (
              <div className="flex max-w-md gap-2">
                <input
                  aria-label={`Add ${type.displayName.toLowerCase()} values`}
                  placeholder="Enter values separated by commas"
                  value={customInputs[type.id] ?? ''}
                  onChange={event => setCustomInputs(prev => ({ ...prev, [type.id]: event.target.value }))}
                  onKeyDown={event => {
                    if (event.key === 'Enter') { event.preventDefault(); addCustomValues(type); }
                  }}
                  className={inputClass}
                />
                <button type="button" onClick={() => addCustomValues(type)} className="shrink-0 rounded-lg border border-orange-200 bg-white px-3 text-sm text-orange-700">Add values</button>
              </div>
            )}
          </fieldset>
        );
      })}

      {count > MAX_COMBINATIONS && <p role="alert" className="text-sm text-red-600">Select fewer values. Add up to {MAX_COMBINATIONS} combinations at a time.</p>}

      {combinations.length > 0 && (
        <>
          <label className="block max-w-sm text-sm font-medium text-gray-700">
            Stock location for these variants
            <select value={locationId} onChange={event => setChosenLocationId(event.target.value)} className={`${inputClass} mt-1`}>
              <option value="">Select location</option>
              {locations.map(location => <option key={location.id} value={location.id}>{location.name}{location.code ? ` (${location.code})` : ''}</option>)}
            </select>
          </label>
          <div className="max-h-72 overflow-auto rounded-lg border border-orange-100 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-orange-50"><tr><th className="px-3 py-2 font-medium">Variant</th><th className="w-36 px-3 py-2 font-medium">Initial stock</th></tr></thead>
              <tbody>
                {combinations.map(attrs => {
                  const key = variantCombinationKey(attrs);
                  const label = orderedTypes.map(type => attrs[type.name]).join(' / ');
                  return (
                    <tr key={key} className="border-t border-gray-100">
                      <td className="px-3 py-2">{label}</td>
                      <td className="px-3 py-2">
                        {existingKeys.has(key) ? <span className="text-xs text-gray-500">Already added</span> : (
                          <input
                            type="number" min="0" step="1" placeholder="0"
                            aria-label={`Initial stock for ${label}`}
                            value={quantities[key] ?? ''}
                            onChange={event => setQuantities(prev => ({ ...prev, [key]: event.target.value }))}
                            className={inputClass}
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {invalidQty && <p role="alert" className="text-xs text-red-600">Stock must be a whole number of 0 or more.</p>}
      {needsLocation && !locationId && <p role="alert" className="text-xs text-red-600">Choose a stock location before adding opening stock.</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={newCombinations.length === 0 || invalidQty || (needsLocation && !locationId)}
          onClick={() => onAdd(newCombinations.map(attrValues => ({ attrValues, initQty: quantities[variantCombinationKey(attrValues)] ?? '' })), locationId)}
          className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" /> Add {newCombinations.length} {newCombinations.length === 1 ? 'variant' : 'variants'}
        </button>
        <span className="text-xs text-gray-500">Uses the product prices. You can edit each variant below.</span>
      </div>
    </div>
  );
}
