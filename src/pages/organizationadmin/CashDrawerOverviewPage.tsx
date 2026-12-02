import { getCurrencyCode } from '@/utils/regionalRuntime';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { formatMoneyAmount } from '@/utils/currency';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { format, isValid } from 'date-fns';
import {
  AlertCircle,
  Banknote,
  ChevronDown,
  ChevronUp,
  Download,
  History,
  Loader2,
  Printer,
  RefreshCw,
  Store,
  Wallet,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import useCashDrawer, {
  type BranchesDrawerOverview,
  type BranchDrawerOverviewItem,
} from '../../hooks/useCashDrawer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import DenominationCounter, { sumDenominations } from '@/components/common/DenominationCounter';
import VoucherFormatModal, { type VoucherPaperFormat } from '@/components/common/VoucherFormatModal';
import { printVoucherHtml } from '@/utils/printVoucherHtml';

const fmt = (n: number | null | undefined) =>
  n == null ? '—' : `${getCurrencyCode()} ${formatMoneyAmount(Number(n))}`;

const fmtTime = (value?: string | null) => {
  if (!value) return '—';
  const d = new Date(value);
  return isValid(d) ? format(d, 'dd MMM yyyy, hh:mm a') : '—';
};

export default function CashDrawerOverviewPage() {
  const [searchParams] = useSearchParams();
  const {
    getBranchesOverview,
    getDrawerHistory,
    fetchDrawerReceiptHtml,
    openDrawer,
    closeDrawer,
    loading,
  } = useCashDrawer();
  const today = format(new Date(), 'yyyy-MM-dd');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [overview, setOverview] = useState<BranchesDrawerOverview | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(searchParams.get('locationId'));
  const [historyByLocation, setHistoryByLocation] = useState<Record<string, any[]>>({});
  const [historyLoadingId, setHistoryLoadingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'CLOSED'>('ALL');
  const [receiptDrawerId, setReceiptDrawerId] = useState<string | null>(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);

  // Admin open/close dialogs
  const [drawerDialog, setDrawerDialog] = useState<'open' | 'close' | null>(null);
  const [targetBranch, setTargetBranch] = useState<BranchDrawerOverviewItem | null>(null);
  const [openingBalance, setOpeningBalance] = useState('');
  const [closingBalance, setClosingBalance] = useState('');
  const [drawerNotes, setDrawerNotes] = useState('');
  const [useDenoms, setUseDenoms] = useState(false);
  const [denomCounts, setDenomCounts] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);

  const loadOverview = useCallback(async () => {
    setPageLoading(true);
    try {
      const res = await getBranchesOverview({ startDate, endDate });
      setOverview((res as any)?.data ?? null);
      setHistoryByLocation({});
    } catch {
      toast.error('Failed to load cash drawer overview');
      setOverview(null);
    } finally {
      setPageLoading(false);
    }
  }, [getBranchesOverview, startDate, endDate]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    const locId = searchParams.get('locationId');
    if (!locId || !overview?.branches?.length) return;
    const branch = overview.branches.find((b) => b.locationId === locId);
    if (!branch) return;
    setExpandedId(locId);
  }, [searchParams, overview]);

  const branches = useMemo(() => {
    // Show all branches so admins can open drawers that have no sessions yet.
    const list = overview?.branches ?? [];
    if (statusFilter === 'ALL') return list;
    return list.filter((branch) => branch.status === statusFilter);
  }, [overview, statusFilter]);

  const resetDrawerForm = () => {
    setOpeningBalance('');
    setClosingBalance('');
    setDrawerNotes('');
    setUseDenoms(false);
    setDenomCounts({});
  };

  const startOpenDrawer = (
    branch: BranchDrawerOverviewItem,
    e?: { stopPropagation: () => void },
  ) => {
    e?.stopPropagation();
    resetDrawerForm();
    setTargetBranch(branch);
    setDrawerDialog('open');
  };

  const startCloseDrawer = (
    branch: BranchDrawerOverviewItem,
    e?: { stopPropagation: () => void },
  ) => {
    e?.stopPropagation();
    resetDrawerForm();
    setTargetBranch(branch);
    setDrawerDialog('close');
  };

  const handleConfirmOpen = async () => {
    if (!targetBranch) return;
    const amount = useDenoms ? sumDenominations(denomCounts) : parseFloat(openingBalance);
    if (!Number.isFinite(amount) || amount < 0) {
      toast.error('Enter a valid opening balance');
      return;
    }
    setSubmitting(true);
    try {
      await openDrawer(targetBranch.locationId, amount, drawerNotes || undefined, {
        openingDenominations: useDenoms ? denomCounts : undefined,
      });
      toast.success(`Drawer opened for ${targetBranch.locationName}`);
      setDrawerDialog(null);
      setTargetBranch(null);
      await loadOverview();
    } catch {
      toast.error('Failed to open drawer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmClose = async () => {
    if (!targetBranch?.activeDrawer) return;
    const amount = useDenoms ? sumDenominations(denomCounts) : parseFloat(closingBalance);
    if (!Number.isFinite(amount) || amount < 0) {
      toast.error('Enter a valid closing balance');
      return;
    }
    setSubmitting(true);
    try {
      await closeDrawer(targetBranch.activeDrawer.id, amount, drawerNotes || undefined, {
        closingDenominations: useDenoms ? denomCounts : undefined,
      });
      toast.success(`Drawer closed for ${targetBranch.locationName}`);
      setDrawerDialog(null);
      setTargetBranch(null);
      await loadOverview();
    } catch {
      toast.error('Failed to close drawer');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleExpand = async (branch: BranchDrawerOverviewItem) => {
    if (expandedId === branch.locationId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(branch.locationId);
    if (historyByLocation[branch.locationId]) return;

    setHistoryLoadingId(branch.locationId);
    try {
      const res = await getDrawerHistory(branch.locationId, 1, 100, {
        startDate,
        endDate,
      });
      setHistoryByLocation((prev) => ({
        ...prev,
        [branch.locationId]: (res as any)?.data ?? [],
      }));
    } catch {
      toast.error('Failed to load branch history');
    } finally {
      setHistoryLoadingId(null);
    }
  };

  const openPrint = (drawerId: string) => {
    setReceiptDrawerId(drawerId);
    setIsReceiptOpen(true);
  };

  const exportCsv = () => {
    if (!branches.length) {
      toast.error('Nothing to export');
      return;
    }
    const lines = [
      ['Branch', 'Code', 'Status', 'Opened By', 'Opened At', 'Opening Balance', 'Opens In Range'].join(','),
    ];
    for (const b of branches) {
      lines.push(
        [
          `"${b.locationName}"`,
          b.locationCode || '',
          b.status,
          b.activeDrawer?.openedBy || '',
          b.activeDrawer?.openedAt || '',
          b.activeDrawer?.openingBalance ?? '',
          b.todayOpenCount,
        ].join(','),
      );
      for (const s of b.todaySessions || []) {
        lines.push(
          [
            `"${b.locationName} session"`,
            s.id,
            s.status,
            s.openedBy || '',
            s.openedAt || '',
            s.openingBalance ?? '',
            s.closingBalance ?? '',
          ].join(','),
        );
      }
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cash-drawer-${startDate}-to-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Report downloaded');
  };

  if (pageLoading && !overview) {
    return (
      <div className="p-4 sm:p-6 space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  const summary = overview?.summary;

  return (
    <div className="p-4 sm:p-6 space-y-6 mx-auto max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Wallet className="text-emerald-600" size={24} />
            Cash Drawer  All Branches
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Live open/closed status, session counts for a date range, print &amp; export
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Input
              type="date"
              value={startDate}
              onChange={(e) => {
                const next = e.target.value;
                setStartDate(next);
                if (next && endDate && next > endDate) setEndDate(next);
              }}
              className="w-[150px] h-9"
              aria-label="From date"
            />
            <span className="text-xs text-gray-400">to</span>
            <Input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-[150px] h-9"
              aria-label="To date"
            />
          </div>
          <div className="flex rounded-lg border border-gray-200 overflow-hidden">
            {(['ALL', 'OPEN', 'CLOSED'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === f
                    ? 'bg-brand-orange text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {f === 'ALL' ? 'All' : f === 'OPEN' ? 'Open' : 'Closed'}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download size={14} className="mr-1" />
            Export report
          </Button>
          <Button variant="outline" size="sm" onClick={() => void loadOverview()} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'animate-spin mr-1' : 'mr-1'} />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border border-gray-100 shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
              <Store size={18} />
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-medium">Branches</p>
              <p className="text-xl font-bold text-gray-900">{summary?.totalBranches ?? 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-gray-100 shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
              <Banknote size={18} />
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-medium">Open now</p>
              <p className="text-xl font-bold text-emerald-700">{summary?.openNow ?? 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-gray-100 shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-slate-50 text-slate-600">
              <AlertCircle size={18} />
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-medium">Closed now</p>
              <p className="text-xl font-bold text-gray-900">{summary?.closedNow ?? 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-gray-100 shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
              <History size={18} />
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-medium">Opens in range</p>
              <p className="text-xl font-bold text-amber-700">{summary?.totalOpensToday ?? 0}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border border-gray-100 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Branch status{' '}
            <span className="text-sm font-normal text-gray-400">
              ({startDate} → {endDate})
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {branches.length === 0 ? (
            <div className="py-16 text-center text-sm text-gray-400">No branches found for this filter.</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Branch</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Opened by</TableHead>
                    <TableHead>Opened at</TableHead>
                    <TableHead>Opening bal.</TableHead>
                    <TableHead className="text-center">Opens in range</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {branches.map((branch) => {
                    const isOpen = branch.status === 'OPEN';
                    const expanded = expandedId === branch.locationId;
                    return (
                      <Fragment key={branch.locationId}>
                        <TableRow
                          className="cursor-pointer hover:bg-gray-50/80"
                          onClick={() => void toggleExpand(branch)}
                        >
                          <TableCell>
                            <div className="font-semibold text-gray-900">{branch.locationName}</div>
                            <div className="text-xs text-gray-400">
                              {branch.locationCode || branch.locationType}
                            </div>
                          </TableCell>
                          <TableCell>
                            {isOpen ? (
                              <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">Open</Badge>
                            ) : (
                              <Badge className="bg-slate-100 text-slate-600 border-slate-200">Closed</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-sm text-gray-700">
                            {branch.activeDrawer?.openedBy || '—'}
                          </TableCell>
                          <TableCell className="text-sm text-gray-600">
                            {fmtTime(branch.activeDrawer?.openedAt)}
                          </TableCell>
                          <TableCell className="text-sm font-medium">
                            {branch.activeDrawer ? fmt(branch.activeDrawer.openingBalance) : '—'}
                          </TableCell>
                          <TableCell className="text-center">
                            <span
                              className={`inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-xs font-bold ${
                                branch.todayOpenCount > 0
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-gray-50 text-gray-400'
                              }`}
                            >
                              {branch.todayOpenCount}
                            </span>
                          </TableCell>
                          <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                            {isOpen ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                className="h-7"
                                onClick={(e) => startCloseDrawer(branch, e)}
                              >
                                Close
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                className="h-7 bg-green-600 hover:bg-green-700"
                                onClick={(e) => startOpenDrawer(branch, e)}
                              >
                                Open
                              </Button>
                            )}
                          </TableCell>
                          <TableCell>
                            {expanded ? (
                              <ChevronUp className="w-4 h-4 text-gray-400" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-gray-400" />
                            )}
                          </TableCell>
                        </TableRow>
                        {expanded && (
                          <TableRow>
                            <TableCell colSpan={8} className="bg-slate-50/70 p-4">
                              <div className="space-y-4">
                                <div>
                                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                                    Sessions in range ({branch.todaySessions.length})
                                  </p>
                                  {branch.todaySessions.length === 0 ? (
                                    <p className="text-sm text-gray-400">No drawer opens in this date range.</p>
                                  ) : (
                                    <div className="overflow-x-auto rounded-lg border border-gray-100 bg-white">
                                      <Table>
                                        <TableHeader>
                                          <TableRow>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Opened</TableHead>
                                            <TableHead>Closed</TableHead>
                                            <TableHead>By</TableHead>
                                            <TableHead>Opening</TableHead>
                                            <TableHead>Closing</TableHead>
                                            <TableHead>Variance</TableHead>
                                            <TableHead className="w-20">Print</TableHead>
                                          </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                          {branch.todaySessions.map((s) => (
                                            <TableRow key={s.id}>
                                              <TableCell>
                                                <Badge
                                                  className={
                                                    s.status === 'OPEN'
                                                      ? 'bg-emerald-100 text-emerald-700'
                                                      : 'bg-slate-100 text-slate-600'
                                                  }
                                                >
                                                  {s.status}
                                                </Badge>
                                              </TableCell>
                                              <TableCell className="text-xs">{fmtTime(s.openedAt)}</TableCell>
                                              <TableCell className="text-xs">{fmtTime(s.closedAt)}</TableCell>
                                              <TableCell className="text-xs">
                                                {s.openedBy}
                                                {s.closedBy ? ` → ${s.closedBy}` : ''}
                                              </TableCell>
                                              <TableCell className="text-xs">{fmt(s.openingBalance)}</TableCell>
                                              <TableCell className="text-xs">{fmt(s.closingBalance)}</TableCell>
                                              <TableCell className="text-xs">{fmt(s.variance)}</TableCell>
                                              <TableCell>
                                                <Button
                                                  type="button"
                                                  size="sm"
                                                  variant="outline"
                                                  className="h-7 px-2"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    openPrint(s.id);
                                                  }}
                                                >
                                                  <Printer className="w-3.5 h-3.5" />
                                                </Button>
                                              </TableCell>
                                            </TableRow>
                                          ))}
                                        </TableBody>
                                      </Table>
                                    </div>
                                  )}
                                </div>

                                <div>
                                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                                    Recent history
                                  </p>
                                  {historyLoadingId === branch.locationId ? (
                                    <div className="flex items-center gap-2 text-sm text-gray-400 py-4">
                                      <Loader2 className="w-4 h-4 animate-spin" /> Loading history…
                                    </div>
                                  ) : (historyByLocation[branch.locationId] || []).length === 0 ? (
                                    <p className="text-sm text-gray-400">No history yet.</p>
                                  ) : (
                                    <div className="overflow-x-auto rounded-lg border border-gray-100 bg-white">
                                      <Table>
                                        <TableHeader>
                                          <TableRow>
                                            <TableHead>Opened</TableHead>
                                            <TableHead>Closed</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Opened by</TableHead>
                                            <TableHead>Opening</TableHead>
                                            <TableHead>Closing</TableHead>
                                            <TableHead className="w-20">Print</TableHead>
                                          </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                          {(historyByLocation[branch.locationId] || []).map((row: any) => (
                                            <TableRow key={row.id}>
                                              <TableCell className="text-xs">{fmtTime(row.openedAt)}</TableCell>
                                              <TableCell className="text-xs">{fmtTime(row.closedAt)}</TableCell>
                                              <TableCell className="text-xs">{row.status}</TableCell>
                                              <TableCell className="text-xs">
                                                {row.openedBy?.name || row.openedBy || '—'}
                                              </TableCell>
                                              <TableCell className="text-xs">
                                                {fmt(Number(row.openingBalance))}
                                              </TableCell>
                                              <TableCell className="text-xs">
                                                {row.closingBalance != null
                                                  ? fmt(Number(row.closingBalance))
                                                  : '—'}
                                              </TableCell>
                                              <TableCell>
                                                <Button
                                                  type="button"
                                                  size="sm"
                                                  variant="outline"
                                                  className="h-7 px-2"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    openPrint(row.id);
                                                  }}
                                                >
                                                  <Printer className="w-3.5 h-3.5" />
                                                </Button>
                                              </TableCell>
                                            </TableRow>
                                          ))}
                                        </TableBody>
                                      </Table>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={drawerDialog === 'open'}
        onOpenChange={(o) => {
          if (!o) {
            setDrawerDialog(null);
            setTargetBranch(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wallet size={18} className="text-green-600" />
              Open Cash Drawer
              {targetBranch ? ` — ${targetBranch.locationName}` : ''}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="admin-opening-balance">
                Opening Cash Amount <span className="text-red-500">*</span>
              </Label>
              <Input
                id="admin-opening-balance"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
              />
              <p className="text-xs text-gray-400">
                Count the physical cash in the drawer and enter total.
              </p>
            </div>
            <DenominationCounter
              enabled={useDenoms}
              onEnabledChange={(on) => {
                setUseDenoms(on);
                if (on) setOpeningBalance(String(sumDenominations(denomCounts) || ''));
              }}
              counts={denomCounts}
              onCountsChange={(c) => {
                setDenomCounts(c);
                setOpeningBalance(String(sumDenominations(c)));
              }}
            />
            <div className="space-y-1.5">
              <Label htmlFor="admin-open-notes">Notes (optional)</Label>
              <Textarea
                id="admin-open-notes"
                placeholder="Any notes for this session..."
                value={drawerNotes}
                onChange={(e) => setDrawerNotes(e.target.value)}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDrawerDialog(null);
                setTargetBranch(null);
              }}
            >
              Cancel
            </Button>
            <Button
              className="bg-green-600 hover:bg-green-700"
              onClick={() => void handleConfirmOpen()}
              disabled={submitting}
            >
              {submitting ? (
                <Loader2 size={14} className="animate-spin mr-1" />
              ) : (
                <Wallet size={14} className="mr-1" />
              )}
              Open Drawer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={drawerDialog === 'close'}
        onOpenChange={(o) => {
          if (!o) {
            setDrawerDialog(null);
            setTargetBranch(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <X size={18} className="text-red-500" />
              Close Cash Drawer
              {targetBranch ? ` — ${targetBranch.locationName}` : ''}
            </DialogTitle>
          </DialogHeader>
          {targetBranch?.activeDrawer && (
            <div className="rounded-lg bg-gray-50 border border-gray-200 p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Opening Balance</span>
                <span className="font-semibold">
                  {fmt(targetBranch.activeDrawer.openingBalance)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Expected Closing Cash</span>
                <span className="font-semibold">
                  {fmt(targetBranch.activeDrawer.expectedClosingBalance)}
                </span>
              </div>
            </div>
          )}
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="admin-closing-balance">
                Actual Cash in Drawer <span className="text-red-500">*</span>
              </Label>
              <Input
                id="admin-closing-balance"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={closingBalance}
                onChange={(e) => setClosingBalance(e.target.value)}
              />
              <p className="text-xs text-gray-400">
                Count physical cash and enter the actual amount.
              </p>
            </div>
            <DenominationCounter
              enabled={useDenoms}
              onEnabledChange={(on) => {
                setUseDenoms(on);
                if (on) setClosingBalance(String(sumDenominations(denomCounts) || ''));
              }}
              counts={denomCounts}
              onCountsChange={(c) => {
                setDenomCounts(c);
                setClosingBalance(String(sumDenominations(c)));
              }}
            />
            <div className="space-y-1.5">
              <Label htmlFor="admin-close-notes">Notes (optional)</Label>
              <Textarea
                id="admin-close-notes"
                placeholder="Any discrepancy notes..."
                value={drawerNotes}
                onChange={(e) => setDrawerNotes(e.target.value)}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDrawerDialog(null);
                setTargetBranch(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleConfirmClose()}
              disabled={submitting}
            >
              {submitting ? (
                <Loader2 size={14} className="animate-spin mr-1" />
              ) : (
                <X size={14} className="mr-1" />
              )}
              Close Drawer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <VoucherFormatModal
        isOpen={isReceiptOpen}
        onClose={() => {
          setIsReceiptOpen(false);
          setReceiptDrawerId(null);
        }}
        title="Print Cash Drawer Receipt"
        onConfirm={async (format: VoucherPaperFormat) => {
          if (!receiptDrawerId) return;
          const html = await fetchDrawerReceiptHtml(receiptDrawerId, format);
          if (!html) {
            toast.error('Could not load receipt');
            return;
          }
          printVoucherHtml(html, format);
        }}
      />
    </div>
  );
}
