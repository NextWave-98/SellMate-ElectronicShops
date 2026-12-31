import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAccounting } from '@/hooks/useAccounting';
import { AccountSelect, AccountingField } from './AccountingFields';
import { accountKind, selectStyle } from './shared';
import type { AccountingLocation, AccountingMethod, LedgerAccount } from './shared';

const sourceLabels: Record<string, string> = {
  PAYMENT: 'All payment sources', POS: 'POS sale tender', SALE_PAYMENT: 'Customer collection', SALE_REFUND: 'Sale refund', SALE_INCOME: 'Sale income category', POS_EXPENSE: 'Business expense payment', INSTALLMENT_PAYMENT: 'Installment payment', JOBSHEET_PAYMENT: 'Service job payment', SUPPLIER_PAYMENT: 'Supplier payment',
  QUICK_ENTRY: 'Quick Entry', JOBSHEET_INCOME: 'Service income category', EXPENSE_CATEGORY: 'Expense category', USAGE_CATEGORY: 'Stock usage category',
};
const categorySources = ['SALE_INCOME', 'JOBSHEET_INCOME', 'EXPENSE_CATEGORY', 'USAGE_CATEGORY'];
const categoryOptions: Record<string, string[]> = {
  SALE_INCOME: ['POS', 'DIRECT', 'PHONE', 'WHOLESALE', 'RETAIL'],
  JOBSHEET_INCOME: ['SERVICE'],
  EXPENSE_CATEGORY: ['TRANSPORT', 'UTILITIES', 'MAINTENANCE', 'SALARIES', 'RENT', 'MARKETING', 'OTHER'],
  USAGE_CATEGORY: ['INTERNAL', 'DAMAGED', 'EXPIRED', 'LOST', 'THEFT', 'WRITE_OFF', 'MANUAL', 'OTHER'],
};

type PostingRule = { id: string; source: string; selector: string; locationId: string | null; accountId: string };
const newRule = { source: 'PAYMENT', selector: '', locationId: '', accountId: '' };
const newMethod = { code: '', name: '', settlementMode: 'DIRECT' as 'DIRECT' | 'CLEARING', isActive: true };

export default function AccountingSetupPage() {
  const { listAccounts, getConfiguration, savePostingRule, deletePostingRule, savePaymentMethod } = useAccounting();
  const [accounts, setAccounts] = useState<LedgerAccount[]>([]);
  const [config, setConfig] = useState<{ methods: AccountingMethod[]; locations: AccountingLocation[]; rules: PostingRule[] }>({ methods: [], locations: [], rules: [] });
  const [rule, setRule] = useState(newRule);
  const [method, setMethod] = useState(newMethod);
  const [editingMethod, setEditingMethod] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [loadError, setLoadError] = useState('');
  const load = useCallback(async () => {
    const [chart, configuration] = await Promise.all([listAccounts(), getConfiguration()]);
    if (chart?.data) setAccounts(chart.data);
    if (configuration?.data) { setConfig(configuration.data); setLoadError(''); }
    else setLoadError(configuration?.message || 'Accounting setup could not be loaded.');
  }, [getConfiguration, listAccounts]);
  useEffect(() => { void load(); }, [load]);

  const category = categorySources.includes(rule.source);
  const selectedMethod = config.methods.find((item) => item.code === rule.selector);
  const eligibleAccounts = accounts.filter((account) => {
    if (!account.isActive) return false;
    if (category) return account.type === (rule.source.endsWith('_INCOME') ? 'INCOME' : 'EXPENSE');
    const kind = rule.selector === 'CASH' ? 'CASH' : selectedMethod?.settlementMode === 'CLEARING' ? 'CLEARING' : 'BANK';
    return Boolean(rule.selector) && accountKind(account) === kind;
  });
  const apply = async (type: 'rule' | 'method') => {
    setBusy(true); setMessage('');
    try {
      const result = type === 'rule' ? await savePostingRule({ ...rule, locationId: rule.locationId || null }) : await savePaymentMethod(method);
      setMessage(result?.data ? (type === 'rule' ? 'Posting rule saved.' : 'Payment method saved.') : result?.message || 'Could not save the change.');
      if (result?.data) {
        if (type === 'rule') setRule(newRule);
        else { setMethod(newMethod); setEditingMethod(false); }
        await load();
      }
    } finally { setBusy(false); }
  };

  return <div className="space-y-4">
    {loadError && <p role="alert" className="rounded border border-red-200 p-3 text-sm text-red-800">{loadError}</p>}
    <Card><CardContent className="space-y-4 p-4">
      <div><h2 className="font-semibold">Posting rules</h2><p className="text-sm text-muted-foreground">Choose the account for each payment method or category. Branch rules take priority over organization defaults.</p></div>
      {!accounts.length && <p className="text-sm">Start with the <Link to=".." className="underline">Chart of Accounts</Link> to create cash, HNB, BOC or clearing accounts.</p>}
      <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); if (!busy) void apply('rule'); }}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <AccountingField label="Source"><select className={selectStyle} value={rule.source} onChange={(event) => setRule({ ...rule, source: event.target.value, selector: '', accountId: '' })}>
            {Object.entries(sourceLabels).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select></AccountingField>
          <AccountingField label={category ? 'Category or channel' : 'Payment method'}>
            {category ? <><Input list="accounting-rule-categories" value={rule.selector} onChange={(event) => setRule({ ...rule, selector: event.target.value.toUpperCase(), accountId: '' })} placeholder="Choose or enter a code" required />
              <datalist id="accounting-rule-categories">{categoryOptions[rule.source]?.map((code) => <option key={code} value={code} />)}</datalist></> :
              <select className={selectStyle} value={rule.selector} onChange={(event) => setRule({ ...rule, selector: event.target.value, accountId: '' })} required>
                <option value="">Select a method</option>{config.methods.filter((item) => item.isActive).map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
              </select>}
          </AccountingField>
          <AccountingField label="Branch"><select className={selectStyle} value={rule.locationId} onChange={(event) => setRule({ ...rule, locationId: event.target.value })}>
            <option value="">All branches</option>{config.locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}
          </select></AccountingField>
          <AccountingField label="Post to account"><AccountSelect accounts={eligibleAccounts} value={rule.accountId} onChange={(accountId) => setRule({ ...rule, accountId })} required /></AccountingField>
        </div>
        <Button type="submit" disabled={busy || !rule.accountId || !rule.selector}>Save rule</Button>
      </form>
      <div className="overflow-x-auto"><table className="w-full min-w-[610px] text-sm">
        <thead className="bg-muted/40 text-left text-xs text-muted-foreground"><tr><th className="p-2">Source</th><th className="p-2">Method / category</th><th className="p-2">Branch</th><th className="p-2">Account</th><th className="p-2">Actions</th></tr></thead>
        <tbody>{config.rules.map((item) => <tr className="border-t" key={item.id}>
          <td className="p-2">{sourceLabels[item.source] || item.source}</td><td className="p-2">{config.methods.find((candidate) => candidate.code === item.selector)?.name ?? item.selector}</td>
          <td className="p-2">{config.locations.find((location) => location.id === item.locationId)?.name ?? 'All branches'}</td><td className="p-2 font-medium">{accounts.find((account) => account.id === item.accountId)?.name ?? 'Unavailable account'}</td>
          <td className="p-2 whitespace-nowrap"><Button type="button" variant="ghost" size="sm" aria-label={`Edit ${item.selector} rule`} onClick={() => setRule({ ...item, locationId: item.locationId || '' })}><Pencil size={15} /></Button>
            <Button type="button" variant="ghost" size="sm" aria-label={`Remove ${item.selector} rule`} onClick={async () => {
              if (window.confirm('Remove this rule for future transactions?')) { await deletePostingRule(item.id); await load(); }
            }}><Trash2 size={15} /></Button></td>
        </tr>)}</tbody>
      </table>{!config.rules.length && <p className="px-2 py-4 text-sm text-muted-foreground">No custom rules yet. Add a rule to route a method to a specific account.</p>}</div>
    </CardContent></Card>

    <Card><CardContent className="space-y-4 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h2 className="font-semibold">Payment methods</h2><p className="text-sm text-muted-foreground">Add methods such as HNB Transfer, BOC Transfer or a new payment provider.</p></div>
        <Button variant="outline" onClick={() => { setMethod(newMethod); setEditingMethod(false); }}><Plus size={16} /> New method</Button>
      </div>
      <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); if (!busy) void apply('method'); }}>
        <div className="grid gap-3 md:grid-cols-3">
          <AccountingField label="Method name"><Input placeholder="e.g. HNB Transfer" value={method.name} onChange={(event) => setMethod({ ...method, name: event.target.value })} required /></AccountingField>
          <AccountingField label="Method code"><Input placeholder="e.g. HNB_TRANSFER" value={method.code} disabled={editingMethod} onChange={(event) => setMethod({ ...method, code: event.target.value.toUpperCase().replaceAll(' ', '_') })} pattern="[A-Z][A-Z0-9_\-]{0,63}" required /></AccountingField>
          <AccountingField label="Money received"><select className={selectStyle} value={method.settlementMode} onChange={(event) => setMethod({ ...method, settlementMode: event.target.value as 'DIRECT' | 'CLEARING' })}>
            <option value="DIRECT">Direct to bank</option><option value="CLEARING">Provider pays later</option>
          </select></AccountingField>
        </div>
        {editingMethod && <p className="text-xs text-muted-foreground">Method code stays the same because saved payments use it. You can change the name, money received, and whether it is available for new payments.</p>}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={method.isActive} onChange={(event) => setMethod({ ...method, isActive: event.target.checked })} /> Available for new payments</label>
        <Button type="submit" disabled={busy || !method.code || !method.name.trim()}>Save payment method</Button>
      </form>
      {message && <p role="status" className="text-sm font-medium">{message}</p>}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {config.methods.map((item) => <div className="flex items-center justify-between gap-2 rounded-md border px-3 py-2" key={item.code}>
          <div><p className="text-sm font-medium">{item.name}</p><p className="text-xs text-muted-foreground">{item.settlementMode === 'CLEARING' ? 'Provider settlement' : 'Direct payment'}{item.isActive ? '' : ' · Inactive'}</p></div>
          {!item.builtin && <Button variant="ghost" size="sm" aria-label={`Edit ${item.name}`} onClick={() => { setMethod(item); setEditingMethod(true); }}><Pencil size={15} /></Button>}
        </div>)}
      </div>
    </CardContent></Card>
  </div>;
}
