import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Filter, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAccounting } from '@/hooks/useAccounting';
import { AccountSelect, AccountingField } from './AccountingFields';
import { accountKind, accountingDate, money, selectStyle } from './shared';
import type { AccountingLocation, AccountingMethod, LedgerAccount } from './shared';

const sourceLabels: Record<string, string> = {
 SALE: 'Sale', SALE_PAYMENT: 'Customer collection', SALE_REFUND: 'Sale refund', SALE_CANCELLATION: 'Sale cancellation', POS_EXPENSE: 'Business expense', INSTALLMENT_INCOME: 'Installment interest / fees',
 JOBSHEET: 'Service income', JOB_PAYMENT: 'Service payment', GRN: 'Goods receipt', PO_RECEIVE: 'Direct PO receipt', SUPPLIER_PAYMENT: 'Supplier payment', SUPPLIER_RETURN: 'Supplier return', PRODUCT_USAGE: 'Stock usage',
};
const statusLabels: Record<string, string> = { READY: 'Unposted', REVIEW: 'Needs review', POSTED: 'Posted', REVERSED: 'Reversed' };
const initialFilters = { source: 'JOBSHEET', state: '', from: '', to: '', locationId: '', method: '', accountId: '', search: '' };
type Transaction = {
  source: string; id: string; label: string; eventAt: string; locationName: string | null; amount: string | null;
  method: string | null; detail: string | null; issue: string | null; entryNo: string | null; journalId: string | null; state: string;
};
type Result = { id: string; source: string; status: string; label?: string; message?: string; entryNo?: string;
  lines?: { id: string; accountId: string; account?: { code: string; name: string }; debit: string; credit: string }[] };

const keyOf = (item: { source: string; id: string }) => `${item.source}:${item.id}`;

export default function AccountingTransactionsPage() {
  const { listTransactions, mapTransactions, listAccounts, getConfiguration } = useAccounting();
  const [accounts, setAccounts] = useState<LedgerAccount[]>([]);
  const [config, setConfig] = useState<{ methods: AccountingMethod[]; locations: AccountingLocation[] }>({ methods: [], locations: [] });
  const [filters, setFilters] = useState(initialFilters);
  const [applied, setApplied] = useState(initialFilters);
  const [rows, setRows] = useState<Transaction[]>([]);
  const [selected, setSelected] = useState<Record<string, Transaction>>({});
  const [moneyAccountId, setMoneyAccountId] = useState('');
  const [categoryAccountId, setCategoryAccountId] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<Result[] | null>(null);
  const [previewed, setPreviewed] = useState(false);

  useEffect(() => { void Promise.all([listAccounts(), getConfiguration()]).then(([chart, settings]) => {
    if (chart?.data) setAccounts(chart.data);
    if (settings?.data) setConfig(settings.data);
  }); }, [getConfiguration, listAccounts]);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true); setError('');
    const response = await listTransactions({ ...applied, page });
    if (signal?.aborted) return;
    setLoading(false);
    if (response?.data) { setRows(response.data.rows); setHasMore(response.data.hasMore); }
    else { setRows([]); setHasMore(false); setError(response?.message || 'Could not load source transactions.'); }
  }, [applied, listTransactions, page]);

  useEffect(() => { const controller = new AbortController(); void load(controller.signal); return () => controller.abort(); }, [load]);

  const chosen = Object.values(selected);
  const eligible = rows.filter((row) => row.state === 'READY');
  const allSelected = eligible.length > 0 && eligible.every((row) => selected[keyOf(row)]);
  const moneyEligible = accounts.filter((account) => account.isActive && ['CASH', 'BANK', 'CLEARING'].includes(accountKind(account) || ''));
  const canSetMoney = chosen.length > 0 && chosen.every((row) => ['SALE', 'SALE_PAYMENT', 'SALE_REFUND', 'JOB_PAYMENT', 'SUPPLIER_PAYMENT', 'POS_EXPENSE', 'INSTALLMENT_INCOME'].includes(row.source));
  const hasIncome = chosen.some((row) => ['SALE', 'JOBSHEET'].includes(row.source));
  const hasExpense = chosen.some((row) => ['POS_EXPENSE', 'PRODUCT_USAGE', 'COURIER_COST'].includes(row.source));
  const canSetCategory = chosen.length > 0 && !(hasIncome && hasExpense) && chosen.every((row) => ['SALE', 'JOBSHEET', 'POS_EXPENSE', 'PRODUCT_USAGE', 'COURIER_COST'].includes(row.source));
  const categoryEligible = accounts.filter((account) => account.isActive && account.type === (hasIncome ? 'INCOME' : 'EXPENSE'));
  const invalidate = () => { setResults(null); setPreviewed(false); };
  const toggle = (selection: Transaction[], add: boolean) => {
    setSelected((current) => {
      const next = { ...current };
      for (const row of selection) {
        if (add && Object.keys(next).length < 100) next[keyOf(row)] = row;
        else if (!add) delete next[keyOf(row)];
      }
      return next;
    });
    invalidate();
  };
  const run = async (preview: boolean) => {
    setBusy(true); setError('');
    try {
      const ready = new Set(results?.filter((result) => result.status === 'READY').map(keyOf));
      const items = (preview ? chosen : chosen.filter((row) => ready.has(keyOf(row)))).map(({ source, id }) => ({
        source, id, moneyAccountId: canSetMoney ? moneyAccountId || undefined : undefined,
        categoryAccountId: canSetCategory ? categoryAccountId || undefined : undefined,
      }));
      const response = await mapTransactions(items, preview);
      if (!response?.data) { setError(response?.message || 'Mapping request failed.'); return; }
      setResults(response.data);
      setPreviewed(preview);
      if (!preview) {
        const posted = new Set((response.data as Result[]).filter((result) => result.status !== 'ERROR').map(keyOf));
        setSelected((current) => Object.fromEntries(Object.entries(current).filter(([id]) => !posted.has(id))));
        await load();
      }
    } finally { setBusy(false); }
  };

  return <div className="space-y-4">
    <Card><CardContent className="space-y-4 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h2 className="font-semibold">Transaction mapping</h2><p className="text-sm text-muted-foreground">Find records from POS, jobsheets, suppliers, expenses and stock usage. Review the posting before adding it to the ledger.</p></div>
        <Link to="../setup" className="text-sm font-medium text-orange-800 underline">Manage posting rules</Link>
      </div>
      <form className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(event) => {
        event.preventDefault(); setPage(1); setApplied({ ...filters }); setSelected({}); invalidate();
      }}>
        <AccountingField label="Search"><Input value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} placeholder="Document, name or entry number" /></AccountingField>
        <AccountingField label="Source"><select className={selectStyle} value={filters.source} onChange={(event) => setFilters({ ...filters, source: event.target.value })}>
          {Object.entries(sourceLabels).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
        </select></AccountingField>
        <AccountingField label="Posting status"><select className={selectStyle} value={filters.state} onChange={(event) => setFilters({ ...filters, state: event.target.value })}>
          <option value="">All statuses</option>{Object.entries(statusLabels).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
        </select></AccountingField>
        <AccountingField label="Branch"><select className={selectStyle} value={filters.locationId} onChange={(event) => setFilters({ ...filters, locationId: event.target.value })}>
          <option value="">All branches and shared</option>{config.locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}
        </select></AccountingField>
        <AccountingField label="From"><Input type="date" value={filters.from} onChange={(event) => setFilters({ ...filters, from: event.target.value })} /></AccountingField>
        <AccountingField label="To"><Input type="date" min={filters.from} value={filters.to} onChange={(event) => setFilters({ ...filters, to: event.target.value })} /></AccountingField>
        <AccountingField label="Payment method"><select className={selectStyle} value={filters.method} onChange={(event) => setFilters({ ...filters, method: event.target.value })}>
          <option value="">All methods</option>{config.methods.map((method) => <option key={method.code} value={method.code}>{method.name}</option>)}
        </select></AccountingField>
        <AccountingField label="Posted account"><AccountSelect accounts={accounts} value={filters.accountId} onChange={(accountId) => setFilters({ ...filters, accountId })} placeholder="All accounts" /></AccountingField>
        <Button type="submit" variant="outline"><Filter size={15} /> Apply filters</Button>
        <Button type="button" variant="ghost" onClick={() => { setFilters(initialFilters); setApplied(initialFilters); setPage(1); setSelected({}); invalidate(); }}>Clear filters</Button>
      </form>
      {error && <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-800">{error}</p>}
      {chosen.length > 0 && <div className="space-y-3 rounded-md border border-orange-200 bg-orange-50/40 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">{chosen.length} selected <span className="font-normal text-muted-foreground">· up to 100 per batch</span></p><Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => { setSelected({}); invalidate(); }}>Clear selection</Button></div>
        <div className="grid items-end gap-2 md:grid-cols-3">
          {canSetMoney && <AccountingField label="Assign cash, bank or clearing account"><AccountSelect accounts={moneyEligible} value={moneyAccountId} onChange={(id) => { setMoneyAccountId(id); invalidate(); }} placeholder="Use posting rules" /></AccountingField>}
          {canSetCategory && <AccountingField label="Assign income or expense category"><AccountSelect accounts={categoryEligible} value={categoryAccountId} onChange={(id) => { setCategoryAccountId(id); invalidate(); }} placeholder="Use posting rules" /></AccountingField>}
          <Button type="button" disabled={busy} variant="outline" onClick={() => void run(true)}>Preview selected</Button>
        </div>
      </div>}
      <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-sm">
        <thead className="bg-muted/50 text-left text-xs text-muted-foreground"><tr>
          <th className="p-2"><input type="checkbox" aria-label="Select eligible transactions on this page" checked={allSelected} disabled={!eligible.length || busy} onChange={(event) => toggle(eligible, event.target.checked)} /></th>
          <th className="p-2">Date</th><th className="p-2">Source and document</th><th className="p-2">Branch</th><th className="p-2">Method</th><th className="p-2 text-right">Amount</th><th className="p-2">Ledger status</th>
        </tr></thead>
        <tbody>{rows.map((row) => <tr key={keyOf(row)} className="border-t">
          <td className="p-2"><input type="checkbox" aria-label={`Select ${row.label}`} checked={Boolean(selected[keyOf(row)])} disabled={row.state !== 'READY' || busy} onChange={(event) => toggle([row], event.target.checked)} /></td>
          <td className="p-2 whitespace-nowrap">{row.eventAt ? accountingDate(new Date(row.eventAt)) : '—'}</td>
          <td className="p-2"><p className="font-medium">{row.label}</p><p className="text-xs text-muted-foreground">{[sourceLabels[row.source], row.detail].filter(Boolean).join(' · ')}</p>{row.issue && <p className="text-xs text-amber-800">{row.issue}</p>}</td>
          <td className="p-2">{row.locationName ?? 'Shared'}</td><td className="p-2">{config.methods.find((method) => method.code === row.method)?.name ?? row.method ?? '—'}</td>
          <td className="p-2 text-right tabular-nums">{row.amount == null ? '—' : money(row.amount)}</td>
          <td className="p-2"><Badge variant={row.state === 'POSTED' ? 'default' : 'outline'}>{statusLabels[row.state]}</Badge>{row.journalId && <Link className="ml-2 whitespace-nowrap text-xs underline" to={`../journals?entry=${row.journalId}`}>{row.entryNo}</Link>}</td>
        </tr>)}</tbody>
      </table></div>
      {loading ? <p role="status" className="text-sm text-muted-foreground">Loading transactions…</p> : !rows.length && <p className="py-3 text-sm text-muted-foreground">No transactions match these filters.</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button size="sm" variant="ghost" disabled={loading} onClick={() => void load()}><RefreshCw size={15} /> Refresh</Button>
        <div className="flex items-center gap-2 text-sm"><Button size="sm" variant="outline" disabled={page === 1 || loading} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page}</span><Button size="sm" variant="outline" disabled={!hasMore || loading} onClick={() => setPage(page + 1)}>Next</Button></div>
      </div>
    </CardContent></Card>
    {results && <Card><CardContent className="space-y-3 p-4" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{previewed ? 'Mapping preview' : 'Posting results'}</h2>
        {previewed && <Button disabled={busy || !results.some((result) => result.status === 'READY')} onClick={() => void run(false)}><Check size={16} /> Post ready transactions</Button>}</div>
      {results.map((result) => <div key={keyOf(result)} className="rounded-md border p-3 text-sm">
        <p className="font-medium">{result.label ?? selected[keyOf(result)]?.label ?? sourceLabels[result.source]} · {result.status}</p>
        {result.message && <p className={result.status === 'ERROR' ? 'text-red-700' : 'text-muted-foreground'}>{result.message}</p>}
        {result.entryNo && <p className="font-mono text-xs">{result.entryNo}</p>}
        {result.lines?.map((line) => <div className="flex flex-wrap items-center gap-2 py-1" key={line.id}>
          <ArrowRight size={13} /> <span>{line.account ? `${line.account.code} · ${line.account.name}` : accounts.find((account) => account.id === line.accountId)?.name}</span>
          <span className="text-xs text-muted-foreground">{Number(line.debit) ? `Debit ${money(line.debit)}` : `Credit ${money(line.credit)}`}</span>
        </div>)}
      </div>)}
    </CardContent></Card>}
  </div>;
}
