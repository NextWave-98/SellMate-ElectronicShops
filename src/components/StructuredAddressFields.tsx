import { getClientRegion } from '../utils/regionalRuntime';
export type StructuredAddress={line1:string;line2:string;locality:string;region:string;postalCode:string;country:string};
export default function StructuredAddressFields({value,onChange}:{value?:StructuredAddress|null;onChange:(value:StructuredAddress|null)=>void}){
  return <fieldset className="my-3 space-y-3 rounded border p-3"><legend className="px-1 text-sm font-semibold">International address fields</legend>
    <label className="flex gap-2 text-sm"><input type="checkbox" checked={Boolean(value)} onChange={(e)=>onChange(e.target.checked?{line1:'',line2:'',locality:'',region:'',postalCode:'',country:getClientRegion().countryCode}:null)}/>Use structured address</label>
    {value&&<div className="grid gap-3 sm:grid-cols-2">{([['line1','Address line 1'],['line2','Address line 2'],['locality','Town / locality'],['region','State / region'],['postalCode','Postal code'],['country','ISO country code']] as const).map(([key,label])=><label className="text-sm" key={key}>{label}<input
      className="mt-1 w-full rounded border p-2" type="text" required={key==='line1'||key==='country'} maxLength={key==='country'?2:key==='postalCode'?20:200} value={value[key]}
      onChange={(e)=>onChange({...value,[key]:key==='country'?e.target.value.toUpperCase():e.target.value})}/></label>)}
      <p className="text-xs text-slate-500 sm:col-span-2">Postal codes retain letters, spaces and leading zeros. These fields supply the formatted address when saved.</p>
    </div>}
  </fieldset>;
}
