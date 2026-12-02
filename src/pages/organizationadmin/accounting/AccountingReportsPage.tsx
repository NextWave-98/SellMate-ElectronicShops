const getCurrencyCode = () => 'LKR';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, BarChart3, Scale, Users, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { useAccounting } from '../../../hooks/useAccounting';
import { money, todayISO, monthStart } from './shared';
import AccountingProfitLoss from './AccountingProfitLoss';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AccountingField } from './AccountingFields';
import { selectStyle } from './shared';
import type { AccountingLocation } from '@/types/accounting.types';
import { DateBasis, dateBasisLabels } from '@/types/reports.types';
import { useReportDateBasis } from '@/hooks/useReportDateBasis';
import { ReportDateBasisPicker } from '@/components/common/ReportDateBasisPicker';

/** Financial reports: P&L, balance sheet, trial balance, AR/AP aging + CSV / print. */
export default function AccountingReportsPage() {
  const { profitAndLoss, balanceSheet, trialBalance, arAging, apAging, cashMovement, generalLedger, getConfiguration } = useAccounting();

  const [pnlResult, setPnl] = useState<any>(null);
  const [pnlDateBasis, setPnlDateBasis] = useReportDateBasis('accounting-profit-loss', DateBasis.ACTIVITY);
  const [bs, setBs] = useState<any>(null);
  const [tb, setTb] = useState<any>(null);
  const [ar, setAr] = useState<any>(null);
  const [ap, setAp] = useState<any>(null);
  const [cash, setCash] = useState<any>(null);
  const [detail, setDetail] = useState<any>(null);
  const [locations, setLocations] = useState<AccountingLocation[]>([]);
  const [branch, setBranch] = useState('');
  useEffect(() => { void getConfiguration().then((result) => { if (result?.data) setLocations(result.data.locations); }); }, [getConfiguration]);
  const [rFrom, setRFrom] = useState(monthStart());
  const [rTo, setRTo] = useState(todayISO());
  const pnl = pnlResult?.dateBasis === pnlDateBasis && pnlResult?.from === rFrom &&
    pnlResult?.to === rTo && pnlResult?.requestedBranch === branch ? pnlResult : null;
  const validRange = Boolean(rFrom && rTo && rFrom <= rTo);
  const reset = () => { setPnl(null); setBs(null); setTb(null); setAr(null); setAp(null); setCash(null); };
  const runPnl = async () => { const r = await profitAndLoss(rFrom, rTo, branch || undefined, pnlDateBasis); if (r?.data) { reset(); setPnl({ ...r.data, requestedBranch: branch }); } };
  const runBs = async () => { const r = await balanceSheet(rTo); if (r?.data) { reset(); setBs(r.data); } };
  const runTb = async () => { const r = await trialBalance(rTo); if (r?.data) { reset(); setTb(r.data); } };
  const runAr = async () => { const r = await arAging(rTo); if (r?.data) { reset(); setAr(r.data); } };
  const runAp = async () => { const r = await apAging(rTo); if (r?.data) { reset(); setAp(r.data); } };
  const runCash = async () => { const r = await cashMovement(rFrom, rTo); if (r?.data) { reset(); setCash(r.data); } };
  const openDetail = async (id: string, from: string, to: string, locationId?: string, dateBasis?: DateBasis) => { const r = await generalLedger(id, from, to, locationId, dateBasis); if (r?.data) setDetail(r.data); };

  const exportCSV = (rows: any[], headers: string[], keys: string[], filename: string) => {
    const esc = (v: any) => {
      const value = String(v ?? '');
      return `"${(typeof v === 'string' && /^[=+@\-\t\r\n]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;
    };
    const csv = [headers.join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
  };

  const exportActiveCsv = () => {
    if (tb) {
      exportCSV(tb.rows, ['Code', 'Name', 'Type', 'Debit', 'Credit'], ['code', 'name', 'type', 'debit', 'credit'], 'trial-balance.csv');
      return;
    }
    if (pnl) {
      const rows = [
        { section: 'BASIS', name: pnl.basis === 'OPERATIONS' ? 'Operational records (accrual)' : 'Posted ledger', amount: '' },
        { section: 'DATE BASIS', name: dateBasisLabels[pnlDateBasis], amount: '' },
        { section: 'PERIOD', name: `${pnl.from} to ${pnl.to}`, amount: '' },
        ...(pnl.unpostedCount ? [{ section: 'REVIEW', name: `${pnl.unpostedCount} sources await posting or review`, amount: '' }] : []),
        ...(pnl.missingCostCount ? [{ section: 'REVIEW', name: `${pnl.missingCostCount} stock or product records have no recorded cost`, amount: '' }] : []),
        ...pnl.income.map((r: any) => ({ section: 'INCOME', ...r })),
        { section: 'INCOME', code: '', name: 'Total Income', amount: pnl.totalIncome },
        ...pnl.directCosts.map((r: any) => ({ section: 'DIRECT COST', ...r })),
        { section: 'DIRECT COST', name: 'Total direct costs', amount: pnl.totalDirectCost },
        { section: 'GROSS', name: 'Gross Profit', amount: pnl.grossProfit },
        ...pnl.operatingExpenses.map((r: any) => ({ section: 'OPERATING EXPENSE', ...r })),
        { section: 'OPERATING EXPENSE', name: 'Total operating expenses', amount: Math.round((pnl.totalExpense - pnl.totalDirectCost) * 100) / 100 },
        { section: 'TOTAL EXPENSES', name: 'Direct costs + operating expenses', amount: pnl.totalExpense },
        { section: 'NET', code: '', name: 'Net Profit', amount: pnl.netProfit },
        ...(pnl.activity ? [
          { section: 'PAYMENTS (information)', name: 'Sale receipts', amount: pnl.activity.saleReceived },
          { section: 'PAYMENTS (information)', name: 'Jobsheet receipts', amount: pnl.activity.jobsheetReceived },
          { section: 'PAYMENTS (information)', name: 'Outstanding on jobs completed in this period', amount: pnl.activity.jobsheetOutstanding },
          { section: 'PAYMENTS (information)', name: 'Jobsheet advances', amount: pnl.activity.jobsheetAdvances },
          { section: 'PAYMENTS (information)', name: `Supplier payments (${pnl.activity.supplierScope})`, amount: pnl.activity.supplierPaid },
          ...pnl.activity.methods.map((r: any) => ({ section: 'PAYMENT METHOD (information)', code: r.source, name: r.method, amount: r.amount })),
        ] : []),
      ];
      exportCSV(rows, ['Section', 'Code', 'Name', 'Amount'], ['section', 'code', 'name', 'amount'], `profit-and-loss-${pnlDateBasis}.csv`);
      return;
    }
    if (cash) {
      exportCSV(cash.rows, ['Code', 'Account', 'Kind', 'Opening', 'Inflow', 'Outflow', 'Closing'], ['code', 'name', 'kind', 'opening', 'inflow', 'outflow', 'closing'], 'cash-and-bank.csv');
      return;
    }
    if (bs) {
      const rows = [
        ...bs.assets.map((r: any) => ({ section: 'ASSET', ...r })),
        ...bs.liabilities.map((r: any) => ({ section: 'LIABILITY', ...r })),
        ...bs.equity.map((r: any) => ({ section: 'EQUITY', ...r })),
      ];
      exportCSV(rows, ['Section', 'Code', 'Name', 'Amount'], ['section', 'code', 'name', 'amount'], 'balance-sheet.csv');
      return;
    }
    if (ar) {
      exportCSV(ar.rows, ['Party', '0-30', '31-60', '61-90', '90+', 'Total'], ['partyName', '0-30', '31-60', '61-90', '90+', 'total'], 'ar-aging.csv');
      return;
    }
    if (ap) {
      exportCSV(ap.rows, ['Party', '0-30', '31-60', '61-90', '90+', 'Total'], ['partyName', '0-30', '31-60', '61-90', '90+', 'total'], 'ap-aging.csv');
    }
  };

  const printReports = () => {
    const fmt = (n: any) => `${getCurrencyCode()} ${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
    const escape = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));
    let html = '<h1>Financial Reports</h1>';
    if (pnl) {
      const row = (label: string, amount: number, bold = false) => `<tr><td>${bold ? '<b>' : ''}${escape(label)}${bold ? '</b>' : ''}</td><td style="text-align:right">${bold ? '<b>' : ''}${fmt(amount)}${bold ? '</b>' : ''}</td></tr>`;
      html += `<h2>Profit &amp; Loss (${escape(pnl.from)} to ${escape(pnl.to)})</h2><p>${pnl.basis === 'OPERATIONS' ? 'Operational records (accrual)' : 'Posted ledger'} · ${dateBasisLabels[pnlDateBasis]}</p>`;
      if (pnl.unpostedCount) html += `<p>${pnl.unpostedCount} sources await posting or review. Totals are incomplete until reviewed.</p>`;
      if (pnl.missingCostCount) html += `<p>${pnl.missingCostCount} stock or product records have no recorded cost.</p>`;
      html += '<table><tr><th>Income</th><th></th></tr>';
      pnl.income.forEach((r: any) => { html += row(r.name, r.amount); });
      html += row('Total income', pnl.totalIncome, true) + '<tr><th>Direct costs</th><th></th></tr>';
      pnl.directCosts.forEach((r: any) => { html += row(r.name, r.amount); });
      html += row('Total direct costs', pnl.totalDirectCost, true) + row('Gross profit', pnl.grossProfit, true) + '<tr><th>Operating expenses</th><th></th></tr>';
      pnl.operatingExpenses.forEach((r: any) => { html += row(r.name, r.amount); });
      html += row('Total operating expenses', pnl.totalExpense - pnl.totalDirectCost, true) + row('Total expenses (direct + operating)', pnl.totalExpense, true) + row(`Net ${pnl.netProfit >= 0 ? 'profit' : 'loss'}`, pnl.netProfit, true);
      if (pnl.activity) {
        html += '<tr><th>Payments &amp; balances (information)</th><th></th></tr>';
        html += row('Sale receipts', pnl.activity.saleReceived) + row('Jobsheet receipts', pnl.activity.jobsheetReceived) + row('Outstanding on jobs completed in this period', pnl.activity.jobsheetOutstanding) + row('Jobsheet advances', pnl.activity.jobsheetAdvances) + row(`Supplier payments (${pnl.activity.supplierScope})`, pnl.activity.supplierPaid);
        pnl.activity.methods.forEach((r: any) => { html += row(`${r.source} · ${r.method}`, r.amount); });
      }
      html += '</table>';
    }
    if (bs) {
      html += `<h2>Balance Sheet (as of ${bs.asOf || 'today'})</h2><table><tr><th>Assets</th><th></th></tr>`;
      bs.assets.forEach((r: any) => { html += `<tr><td>${r.name}</td><td style="text-align:right">${fmt(r.amount)}</td></tr>`; });
      html += `<tr><td><b>Total Assets</b></td><td style="text-align:right"><b>${fmt(bs.totalAssets)}</b></td></tr><tr><th>Liabilities &amp; Equity</th><th></th></tr>`;
      [...bs.liabilities, ...bs.equity].forEach((r: any) => { html += `<tr><td>${r.name}</td><td style="text-align:right">${fmt(r.amount)}</td></tr>`; });
      html += `<tr><td><b>Total Liabilities + Equity</b></td><td style="text-align:right"><b>${fmt(bs.totalLiabilities + bs.totalEquity)}</b></td></tr></table>`;
    }
    if (tb) {
      html += `<h2>Trial Balance (as of ${tb.asOf || 'today'})</h2><table><tr><th>Account</th><th style="text-align:right">Debit</th><th style="text-align:right">Credit</th></tr>`;
      tb.rows.forEach((r: any) => { html += `<tr><td>${r.code} ${r.name}</td><td style="text-align:right">${r.debit ? fmt(r.debit) : ''}</td><td style="text-align:right">${r.credit ? fmt(r.credit) : ''}</td></tr>`; });
      html += `<tr><td><b>Total</b></td><td style="text-align:right"><b>${fmt(tb.totalDebit)}</b></td><td style="text-align:right"><b>${fmt(tb.totalCredit)}</b></td></tr></table>`;
    }
    if (ar) {
      html += `<h2>AR Aging (as of ${ar.asOf})</h2><table><tr><th>Party</th><th>0-30</th><th>31-60</th><th>61-90</th><th>90+</th><th>Total</th></tr>`;
      ar.rows.forEach((r: any) => {
        html += `<tr><td>${r.partyName}</td><td style="text-align:right">${fmt(r['0-30'])}</td><td style="text-align:right">${fmt(r['31-60'])}</td><td style="text-align:right">${fmt(r['61-90'])}</td><td style="text-align:right">${fmt(r['90+'])}</td><td style="text-align:right">${fmt(r.total)}</td></tr>`;
      });
      html += '</table>';
    }
    if (ap) {
      html += `<h2>AP Aging (as of ${ap.asOf})</h2><table><tr><th>Party</th><th>0-30</th><th>31-60</th><th>61-90</th><th>90+</th><th>Total</th></tr>`;
      ap.rows.forEach((r: any) => {
        html += `<tr><td>${r.partyName}</td><td style="text-align:right">${fmt(r['0-30'])}</td><td style="text-align:right">${fmt(r['31-60'])}</td><td style="text-align:right">${fmt(r['61-90'])}</td><td style="text-align:right">${fmt(r['90+'])}</td><td style="text-align:right">${fmt(r.total)}</td></tr>`;
      });
      html += '</table>';
    }
    if (!pnl && !bs && !tb && !ar && !ap) html += '<p>Run a report first, then Print / PDF.</p>';
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>Financial Reports</title><style>body{font-family:sans-serif;padding:24px;color:#111}h1{font-size:20px}h2{font-size:15px;margin-top:20px;color:#c2410c}table{width:100%;border-collapse:collapse;margin-top:6px}td,th{padding:4px 6px;border-bottom:1px solid #eee;font-size:12px;text-align:left}</style></head><body>${html}<script>window.onload=function(){window.print();}<\/script></body></html>`);
    w.document.close();
  };

  const AgingTable = ({ data, title }: { data: any; title: string }) => (
    <Card><CardContent className="p-4">
      <h3 className="font-bold text-orange-800 mb-2">{title} (as of {data.asOf})</h3>
      <table className="w-full text-sm">
        <thead><tr className="text-xs text-muted-foreground text-left">
          <th className="py-1">Party</th>
          <th className="py-1 text-right">0–30</th>
          <th className="py-1 text-right">31–60</th>
          <th className="py-1 text-right">61–90</th>
          <th className="py-1 text-right">90+</th>
          <th className="py-1 text-right">Total</th>
        </tr></thead>
        <tbody>
          {data.rows.map((r: any) => (
            <tr key={r.partyId} className="border-t">
              <td className="py-1">{r.partyName}</td>
              <td className="py-1 text-right">{money(r['0-30'])}</td>
              <td className="py-1 text-right">{money(r['31-60'])}</td>
              <td className="py-1 text-right">{money(r['61-90'])}</td>
              <td className="py-1 text-right">{money(r['90+'])}</td>
              <td className="py-1 text-right font-medium">{money(r.total)}</td>
            </tr>
          ))}
          <tr className="font-bold border-t">
            <td className="py-1">Total</td>
            <td className="py-1 text-right">{money(data.totals['0-30'])}</td>
            <td className="py-1 text-right">{money(data.totals['31-60'])}</td>
            <td className="py-1 text-right">{money(data.totals['61-90'])}</td>
            <td className="py-1 text-right">{money(data.totals['90+'])}</td>
            <td className="py-1 text-right">{money(data.totals.total)}</td>
          </tr>
        </tbody>
      </table>
      {data.rows.length === 0 && <p className="text-sm text-muted-foreground mt-2">No open balances with party links on the ledger.</p>}
    </CardContent></Card>
  );

  return (
    <div className="space-y-4">
      <ReportDateBasisPicker label="P&L date filter" basis={pnlDateBasis} onChange={setPnlDateBasis} />
      <div className="flex flex-wrap gap-3 items-end">
        <div><Label htmlFor="accounting-report-from">From</Label><Input id="accounting-report-from" type="date" value={rFrom} onChange={(e) => setRFrom(e.target.value)} /></div>
        <div><Label htmlFor="accounting-report-to">To / As of</Label><Input id="accounting-report-to" type="date" value={rTo} onChange={(e) => setRTo(e.target.value)} /></div>
        <AccountingField label="P&L branch"><select className={selectStyle} value={branch} onChange={(event) => setBranch(event.target.value)}><option value="">All branches</option>{locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}</select></AccountingField>
        <Button variant="outline" onClick={runPnl} disabled={!validRange}><BarChart3 className="w-4 h-4 mr-1" /> Profit & Loss</Button>
        <Button variant="outline" onClick={runCash}>Cash &amp; Bank</Button>
        <Button variant="outline" onClick={runBs}><Scale className="w-4 h-4 mr-1" /> Balance Sheet</Button>
        <Button variant="outline" onClick={runTb}><FileText className="w-4 h-4 mr-1" /> Trial Balance</Button>
        <Button variant="outline" onClick={runAr}><Users className="w-4 h-4 mr-1" /> AR Aging</Button>
        <Button variant="outline" onClick={runAp}><Truck className="w-4 h-4 mr-1" /> AP Aging</Button>
        <Button variant="outline" onClick={exportActiveCsv} disabled={!tb && !pnl && !bs && !ar && !ap && !cash}>Export CSV</Button>
        <Button variant="outline" onClick={printReports} disabled={Boolean(cash)}>Print / PDF</Button>
      </div>

      {pnl && <AccountingProfitLoss report={pnl} reviewBase="/accounting/reports/profit-and-loss" onCorrected={(next) => setPnl({ ...next, requestedBranch: branch })} onAccount={(id) => void openDetail(id, pnl.from, pnl.to, pnl.locationId || undefined, pnlDateBasis)} />}
      {cash && <Card><CardContent className="space-y-3 p-4">
        <div><h3 className="font-semibold">Cash, bank and provider balances</h3><p className="text-sm text-muted-foreground">{cash.from} to {cash.to} · Net cash movement {money(cash.netCashMovement)}</p></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[540px] text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th>Account</th><th>Kind</th><th className="text-right">Opening</th><th className="text-right">Inflow</th><th className="text-right">Outflow</th><th className="text-right">Closing</th></tr></thead>
          <tbody>{cash.rows.map((row: any) => <tr className="border-t" key={row.id}>
            <td className="py-2"><button className="text-left underline" onClick={() => void openDetail(row.id, cash.from, cash.to)}>{row.name}</button></td><td>{row.kind === 'CLEARING' ? 'Provider due' : row.kind}</td>
            <td className="text-right tabular-nums">{money(row.opening)}</td><td className="text-right tabular-nums">{money(row.inflow)}</td><td className="text-right tabular-nums">{money(row.outflow)}</td><td className="text-right font-medium tabular-nums">{money(row.closing)}</td>
          </tr>)}</tbody></table></div>
      </CardContent></Card>}
      <Dialog open={Boolean(detail)} onOpenChange={(open) => { if (!open) setDetail(null); }}><DialogContent className="max-h-[85vh] max-w-3xl overflow-auto">
        <DialogHeader><DialogTitle>{detail?.account?.name} ledger</DialogTitle></DialogHeader>
        {detail && <table className="w-full text-sm"><thead><tr className="text-left"><th>{detail.dateBasis === DateBasis.CREATED ? 'Created date' : detail.dateBasis === DateBasis.UPDATED ? 'Updated date' : 'Accounting date'}</th><th>Journal</th><th>Memo</th><th className="text-right">Debit</th><th className="text-right">Credit</th></tr></thead>
          <tbody>{detail.rows.map((row: any, index: number) => <tr key={`${row.entryNo}-${index}`} className="border-t"><td className="py-2">{row.reportDate ?? row.date}</td><td>{row.journalEntryId ? <Link to={`../journals?entry=${row.journalEntryId}`} className="underline">{row.entryNo}</Link> : row.entryNo}</td><td>{row.memo}</td><td className="text-right">{row.debit ? money(row.debit) : ''}</td><td className="text-right">{row.credit ? money(row.credit) : ''}</td></tr>)}</tbody></table>}
      </DialogContent></Dialog>

      {bs && (
        <Card><CardContent className="p-4">
          <h3 className="font-bold text-orange-800 mb-2">Balance Sheet (as of {bs.asOf || 'today'})</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">ASSETS</p>
              {bs.assets.map((r: any) => <div key={r.code} className="flex justify-between text-sm"><span>{r.name}</span><span>{money(r.amount)}</span></div>)}
              <div className="flex justify-between text-sm font-bold border-t mt-1 pt-1"><span>Total Assets</span><span>{money(bs.totalAssets)}</span></div>
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground">LIABILITIES</p>
              {bs.liabilities.map((r: any) => <div key={r.code} className="flex justify-between text-sm"><span>{r.name}</span><span>{money(r.amount)}</span></div>)}
              <div className="flex justify-between text-sm font-semibold border-t mt-1 pt-1"><span>Total Liabilities</span><span>{money(bs.totalLiabilities)}</span></div>
              <p className="text-xs font-semibold text-muted-foreground mt-3">EQUITY</p>
              {bs.equity.map((r: any, i: number) => <div key={i} className="flex justify-between text-sm"><span>{r.name}</span><span>{money(r.amount)}</span></div>)}
              <div className="flex justify-between text-sm font-semibold border-t mt-1 pt-1"><span>Total Equity</span><span>{money(bs.totalEquity)}</span></div>
            </div>
          </div>
          <p className={`text-xs mt-3 ${bs.balanced ? 'text-green-600' : 'text-red-600'}`}>{bs.balanced ? '✓ Balanced (Assets = Liabilities + Equity)' : '⚠ Not balanced   check entries'}</p>
        </CardContent></Card>
      )}

      {tb && (
        <Card><CardContent className="p-4">
          <h3 className="font-bold text-orange-800 mb-2">Trial Balance (as of {tb.asOf || 'today'})</h3>
          <table className="w-full text-sm">
            <thead><tr className="text-xs text-muted-foreground text-left"><th className="py-1">Account</th><th className="py-1 text-right">Debit</th><th className="py-1 text-right">Credit</th></tr></thead>
            <tbody>
              {tb.rows.map((r: any) => <tr key={r.id}><td className="py-1">{r.code} {r.name}</td><td className="py-1 text-right">{r.debit ? money(r.debit) : ''}</td><td className="py-1 text-right">{r.credit ? money(r.credit) : ''}</td></tr>)}
              <tr className="font-bold border-t"><td className="py-1">Total</td><td className="py-1 text-right">{money(tb.totalDebit)}</td><td className="py-1 text-right">{money(tb.totalCredit)}</td></tr>
            </tbody>
          </table>
          <p className={`text-xs mt-2 ${tb.balanced ? 'text-green-600' : 'text-red-600'}`}>{tb.balanced ? '✓ Debits = Credits' : '⚠ Out of balance'}</p>
        </CardContent></Card>
      )}

      {ar && <AgingTable data={ar} title="Accounts Receivable Aging" />}
      {ap && <AgingTable data={ap} title="Accounts Payable Aging" />}
    </div>
  );
}
