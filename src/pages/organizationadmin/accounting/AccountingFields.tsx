import type { ReactNode } from 'react';
import { selectStyle } from './shared';
import type { LedgerAccount } from './shared';

export function AccountingField({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid gap-1.5 text-sm font-medium">{label}{children}</label>;
}

export function AccountSelect({ accounts, value, onChange, placeholder = 'Select an account', required }: {
  accounts: LedgerAccount[];
  value: string;
  onChange: (id: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return <select className={selectStyle} value={value} onChange={(event) => onChange(event.target.value)} required={required}>
    <option value="">{placeholder}</option>
    {accounts.map((account) => <option key={account.id} value={account.id}>{account.code} · {account.name}</option>)}
  </select>;
}
