const getCurrencyCode = () => 'LKR';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, FileCheck2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAccounting } from '@/hooks/useAccounting';
import { AccountSelect, AccountingField } from './AccountingFields';
import { accountKind, isMoneyAccount, money, selectStyle, todayISO } from './shared';
import type { AccountingLocation, AccountingMethod, LedgerAccount } from './shared';

const entryTypes = {
  INCOME: { title: 'Manual income', help: 'Record an income receipt that does not already have a sale or job document.' },
  EXPENSE: { title: 'Paid expense', help: 'Record a paid bill such as rent, transport or utilities.' },
  TRANSFER: { title: 'Cash or bank transfer', help: 'Move money between cash and bank accounts, including drawer deposits.' },
  SETTLEMENT: { title: 'Provider payout', help: 'Record a Koko, MintPay, card or other payout received in your bank.' },
} as const;

type EntryKind = keyof typeof entryTypes;
type Preview = { lines: { account: string; debit: number; credit: number }[] };
const blankEntry = () => ({ id: crypto.randomUUID(), kind: 'INCOME' as EntryKind, entryDate: todayISO(), amount: '', fee: '', courierCost: '', moneyAccountId: '', destinationAccountId: '', categoryAccountId: '', paymentMethod: '', locationId: '', memo: '', reference: '' });

export default function AccountingQuickEntry({ accounts, onPosted }: { accounts: LedgerAccount[]; onPosted: () => void }) {
  const { quickEntry, getConfiguration } = useAccounting();
  const [entry, setEntry] = useState(blankEntry);
  const [configuration, setConfiguration] = useState<{ methods: AccountingMethod[]; locations: AccountingLocation[] }>({ methods: [], locations: [] });
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => { void getConfiguration().then((response) => { if (response?.data) setConfiguration(response.data); }); }, [getConfiguration]);

  const movement = entry.kind === 'TRANSFER' || entry.kind === 'SETTLEMENT';
  const settlement = entry.kind === 'SETTLEMENT';
  const cashBank = accounts.filter(isMoneyAccount);
  const availableMoney = settlement ? accounts.filter((account) => account.isActive && accountKind(account) === 'CLEARING')
    : cashBank.filter((account) => !entry.paymentMethod || (entry.paymentMethod === 'CASH' ? accountKind(account) === 'CASH' : accountKind(account) === 'BANK'));
  const categories = accounts.filter((account) => account.isActive && account.type === (entry.kind === 'INCOME' ? 'INCOME' : 'EXPENSE'));
  const canPreview = Boolean(entry.entryDate && Number(entry.amount) > 0 && (entry.moneyAccountId || (!movement && entry.paymentMethod)) &&
    (movement ? entry.destinationAccountId : entry.categoryAccountId) && (!settlement || entry.reference.trim()));

  const change = (values: Partial<typeof entry>) => {
    setEntry((current) => ({ ...current, ...values }));
    setPreview(null);
    setMessage('');
  };
  const submit = async (previewOnly: boolean) => {
    setBusy(true);
    setMessage('');
    try {
      const result = await quickEntry({
        ...entry, amount: Number(entry.amount), fee: settlement ? Number(entry.fee || 0) : 0,
        courierCost: settlement ? Number(entry.courierCost || 0) : 0,
        moneyAccountId: entry.moneyAccountId || undefined,
        destinationAccountId: entry.destinationAccountId || undefined,
        categoryAccountId: entry.categoryAccountId || undefined,
        paymentMethod: entry.paymentMethod || undefined,
        locationId: entry.locationId || undefined,
      }, previewOnly);
      if (!result?.data) {
        setMessage(result?.message || 'The entry could not be processed. Check the selected accounts and date.');
        return;
      }
      if (previewOnly) setPreview(result.data);
      else {
        setMessage(`Posted ${result.data.entryNo}`);
        setEntry((current) => ({ ...current, id: crypto.randomUUID(), amount: '', fee: '', courierCost: '', reference: '', memo: '' }));
        setPreview(null);
        onPosted();
      }
    } finally { setBusy(false); }
  };

  return <Card className="border-orange-200 bg-orange-50/30">
    <CardContent className="space-y-4 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h2 className="font-semibold text-orange-900">Quick Entry</h2><p className="text-sm text-muted-foreground">{entryTypes[entry.kind].help}</p></div>
        <Link to="../mapping" className="text-sm font-medium text-orange-800 underline">Map an existing transaction</Link>
      </div>
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (canPreview && !busy) void submit(true); }}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AccountingField label="Transaction type"><select className={selectStyle} value={entry.kind} onChange={(event) => change({ kind: event.target.value as EntryKind, moneyAccountId: '', destinationAccountId: '', categoryAccountId: '', paymentMethod: '', fee: '', courierCost: '' })}>
            {Object.entries(entryTypes).map(([kind, value]) => <option key={kind} value={kind}>{value.title}</option>)}
          </select></AccountingField>
          <AccountingField label="Accounting date"><Input type="date" value={entry.entryDate} onChange={(event) => change({ entryDate: event.target.value })} required /></AccountingField>
          <AccountingField label="Branch"><select className={selectStyle} value={entry.locationId} onChange={(event) => change({ locationId: event.target.value })}>
            <option value="">Organization / shared</option>{configuration.locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}
          </select></AccountingField>
          <AccountingField label={settlement ? `Gross payout (${getCurrencyCode()})` : `Amount (${getCurrencyCode()})`}><Input type="number" min="0.01" step="0.01" value={entry.amount} onChange={(event) => change({ amount: event.target.value })} required /></AccountingField>
          {!movement && <AccountingField label="Payment method"><select className={selectStyle} value={entry.paymentMethod} onChange={(event) => change({ paymentMethod: event.target.value, moneyAccountId: '' })}>
            <option value="">Choose account directly</option>{configuration.methods.filter((method) => method.isActive && method.settlementMode === 'DIRECT').map((method) => <option key={method.code} value={method.code}>{method.name}</option>)}
          </select></AccountingField>}
          <AccountingField label={settlement ? 'Provider clearing account' : movement || entry.kind === 'EXPENSE' ? 'Pay from' : 'Receive into'}>
            <AccountSelect accounts={availableMoney} value={entry.moneyAccountId} onChange={(moneyAccountId) => change({ moneyAccountId })} placeholder={entry.paymentMethod ? 'Use mapped account' : 'Select an account'} />
          </AccountingField>
          {movement ? <AccountingField label="Deposit into">
            <AccountSelect accounts={cashBank.filter((account) => account.id !== entry.moneyAccountId && (!settlement || accountKind(account) === 'BANK'))} value={entry.destinationAccountId} onChange={(destinationAccountId) => change({ destinationAccountId })} />
          </AccountingField> : <AccountingField label={entry.kind === 'INCOME' ? 'Income category' : 'Expense category'}>
            <AccountSelect accounts={categories} value={entry.categoryAccountId} onChange={(categoryAccountId) => change({ categoryAccountId })} />
          </AccountingField>}
          {settlement && <AccountingField label={`Provider fee (${getCurrencyCode()})`}><Input type="number" min="0" step="0.01" value={entry.fee} onChange={(event) => change({ fee: event.target.value })} placeholder="0.00" /></AccountingField>}
          {settlement && <AccountingField label={`Courier cost deducted (${getCurrencyCode()})`}><Input type="number" min="0" step="0.01" value={entry.courierCost} onChange={(event) => change({ courierCost: event.target.value })} placeholder="0.00" /><p className="text-xs text-muted-foreground">Use for shipment costs already posted to Courier Costs Payable. Provider fee is for additional fees only.</p></AccountingField>}
          <AccountingField label={settlement ? 'Payout reference' : 'Reference (optional)'}><Input maxLength={100} value={entry.reference} onChange={(event) => change({ reference: event.target.value })} /></AccountingField>
          <AccountingField label="Memo (optional)"><Input maxLength={500} value={entry.memo} onChange={(event) => change({ memo: event.target.value })} /></AccountingField>
        </div>
        {preview && <div className="rounded-md border bg-background p-3">
          <p className="mb-2 flex items-center gap-2 text-sm font-medium"><FileCheck2 size={16} /> Ledger preview</p>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th>Account</th><th className="text-right">Debit</th><th className="text-right">Credit</th></tr></thead>
            <tbody>{preview.lines.map((line, index) => <tr className="border-t" key={`${line.account}-${index}`}><td className="py-2">{line.account}</td><td className="text-right tabular-nums">{line.debit ? money(line.debit) : '—'}</td><td className="text-right tabular-nums">{line.credit ? money(line.credit) : '—'}</td></tr>)}</tbody>
          </table></div>
        </div>}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" variant={preview ? 'outline' : 'default'} disabled={!canPreview || busy}><ArrowLeftRight size={16} /> Preview posting</Button>
          {preview && <Button type="button" disabled={busy} onClick={() => void submit(false)}>Post to ledger</Button>}
          {message && <p role="status" className="text-sm font-medium">{message}</p>}
        </div>
      </form>
    </CardContent>
  </Card>;
}
