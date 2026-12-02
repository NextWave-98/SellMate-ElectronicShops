import { formatMoneyAmount } from '@/utils/currency';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';

import { Settings, Play, Lock, LockOpen, CheckCircle, ChevronRight, DollarSign, Users, RefreshCw, UserCog, Pencil, UserPlus, Download, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import { generatePaysheetPdf, type PaysheetOrg } from '@/lib/payroll/paysheet-pdf';

interface PayrollConfig {
  /** false = this organization pays no sales commission */
  commissionEnabled: boolean;
  commissionMode: 'fixed' | 'percentage';
  basicRateValue: number;
  addToBasicSalary: boolean;
  minimumSalesThreshold: number;
  standardWorkingDaysPerMonth: number;
  workingHoursPerDay: number;
  overtimeRateMultiplier: number;
  /** DAY_PRORATED | HOURLY | FULL_BASIC */
  payMode: 'DAY_PRORATED' | 'HOURLY' | 'FULL_BASIC';
  unusedLeaveEncashmentEnabled: boolean;
  unusedLeaveEncashmentRate: number;
  /** Leave days that do not pay when unused (0 = classic quota − used). */
  unusedLeaveEncashmentFloorDays: number;
  /** 0–100; cut this % from earned basic before allowances */
  basicDeductionPercent: number;
  /**
   * When true: keep % cut on basic (EPF on PDF) but add same amount as Bonus
   * so net basic effect stays full.
   */
  reimburseBasicCutAsBonus: boolean;
}

interface AllowanceType {
  id: string;
  code: string;
  name: string;
  defaultAmount: number;
  linkToLeaveUsage: boolean;
  maxLeaveDaysToQualify: number | null;
  isActive: boolean;
  sortOrder: number;
}

interface PayrollRun {
  id: string;
  runNumber: string;
  periodStart: string;
  periodEnd: string;
  status: 'draft' | 'confirmed' | 'locked';
  staffCount: number;
  totalBasicSalary: number;
  totalCommission: number;
  totalPayable: number;
}

interface Payslip {
  id: string;
  staffId: string;
  daysWorked: number;
  totalWorkingDays: number;
  absentDays: number;
  basicSalary: number;
  totalSales: number;
  commissionEarned: number;
  addCommissionToBasic: boolean;
  deductions: number;
  bonuses: number;
  netPayable: number;
  status: string;
  adminNotes: string | null;
  staff?: { staffId: string; user?: { name: string } };
  // What the attendance clock recorded   added so a payslip can be audited.
  hoursWorked?: number;
  standardHours?: number;
  hourlyRate?: number;
  daysIncomplete?: number;
  overtimeHours?: number;
  overtimePay?: number;
  payMode?: string;
  allowancesTotal?: number;
  unusedLeavePay?: number;
  unusedLeaveDays?: number;
  monthlyLeaveQuota?: number;
  monthlyLeaveUsed?: number;
  allowancesBreakdown?: Array<{
    typeId: string;
    code: string;
    name: string;
    amount: number;
    applied: boolean;
    skippedReason?: string | null;
  }>;
}

interface StaffRateRow {
  staff: { id: string; staffId: string; user?: { name?: string; email?: string } };
  currentRate: {
    basicSalary: number;
    commissionMode: string | null;
    rateValue: number | null;
    effectiveFrom: string;
  } | null;
  currentAllowances?: Array<{
    id: string;
    amount: number;
    effectiveFrom: string;
    allowanceTypeId: string;
    code: string;
    name: string;
    linkToLeaveUsage: boolean;
  }>;
}

const runStatusBadge: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700',
  confirmed: 'bg-blue-100 text-blue-700',
  locked: 'bg-green-100 text-green-700',
};

export default function PayrollPage() {
  const configApi = useFetch();
  const runsApi = useFetch();
  const payslipsApi = useFetch<Payslip[]>('/payroll/runs/:id/payslips');
  const runPayrollApi = useFetch();
  const staffRatesApi = useFetch();
  const setRateApi = useFetch();

  const [config, setConfig] = useState<PayrollConfig | null>(null);
  const [configDraft, setConfigDraft] = useState<Partial<PayrollConfig>>({});
  const [configSaving, setConfigSaving] = useState(false);

  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [runsLoading, setRunsLoading] = useState(false);

  const [selectedRun, setSelectedRun] = useState<PayrollRun | null>(null);
  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [payslipModalOpen, setPayslipModalOpen] = useState(false);

  const [runPayrollForm, setRunPayrollForm] = useState({ periodStart: '', periodEnd: '', notes: '' });
  const [runPayrollLoading, setRunPayrollLoading] = useState(false);
  const [runWarnings, setRunWarnings] = useState<string[]>([]);
  const [payrollTab, setPayrollTab] = useState('config');
  const [historyActionId, setHistoryActionId] = useState<string | null>(null);

  // Staff rates
  const [staffRates, setStaffRates] = useState<StaffRateRow[]>([]);
  const [staffRatesLoading, setStaffRatesLoading] = useState(false);
  const [staffRatesPage, setStaffRatesPage] = useState(1);
  const STAFF_RATES_PAGE_SIZE = 8;

  /** Staff with no rate on file   the usual reason a payroll run comes out 0.00. */
  const staffWithoutRate = staffRates
    .filter((r) => !r.currentRate || Number(r.currentRate.basicSalary) <= 0)
    .map((r) => r.staff.user?.name ?? r.staff.staffId);
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffRateRow['staff'] | null>(null);
  const [rateForm, setRateForm] = useState({ basicSalary: '', commissionMode: '', rateValue: '', effectiveFrom: new Date().toISOString().split('T')[0], notes: '' });
  const [rateSaving, setRateSaving] = useState(false);

  const allowanceApi = useFetch();
  const [allowanceTypes, setAllowanceTypes] = useState<AllowanceType[]>([]);
  const [editingAllowanceId, setEditingAllowanceId] = useState<string | null>(null);
  const [allowanceForm, setAllowanceForm] = useState({
    code: '',
    name: '',
    defaultAmount: '0',
    linkToLeaveUsage: false,
    maxLeaveDaysToQualify: '',
  });
  const [allowanceSaving, setAllowanceSaving] = useState(false);

  const resetAllowanceForm = () => {
    setEditingAllowanceId(null);
    setAllowanceForm({
      code: '',
      name: '',
      defaultAmount: '0',
      linkToLeaveUsage: false,
      maxLeaveDaysToQualify: '',
    });
  };

  const startEditAllowance = (row: AllowanceType) => {
    setEditingAllowanceId(row.id);
    setAllowanceForm({
      code: row.code,
      name: row.name,
      defaultAmount: String(row.defaultAmount ?? 0),
      linkToLeaveUsage: row.linkToLeaveUsage === true,
      maxLeaveDaysToQualify:
        row.maxLeaveDaysToQualify == null ? '' : String(row.maxLeaveDaysToQualify),
    });
  };
  const [staffAllowanceModalOpen, setStaffAllowanceModalOpen] = useState(false);
  const [staffAllowanceForm, setStaffAllowanceForm] = useState({
    staffId: '',
    allowanceTypeId: '',
    amount: '',
    effectiveFrom: new Date().toISOString().split('T')[0],
  });
  const [staffAllowanceSaving, setStaffAllowanceSaving] = useState(false);
  const [staffAssignedAllowances, setStaffAssignedAllowances] = useState<
    Array<{ id: string; amount: number; effectiveFrom: string; allowanceType?: { code: string; name: string } }>
  >([]);
  const assignAllowanceCardRef = useRef<HTMLDivElement | null>(null);
  const [allowanceTypesPage, setAllowanceTypesPage] = useState(1);
  const ALLOWANCE_TYPES_PAGE_SIZE = 5;
  const [typeAssignmentsOpen, setTypeAssignmentsOpen] = useState(false);
  const [typeAssignmentsLoading, setTypeAssignmentsLoading] = useState(false);
  const [typeAssignmentsFor, setTypeAssignmentsFor] = useState<AllowanceType | null>(null);
  const [typeAssignments, setTypeAssignments] = useState<
    Array<{
      id: string;
      amount: number;
      effectiveFrom: string;
      staff?: { id: string; staffId: string; user?: { name?: string } };
      allowanceType?: { code: string; name: string };
    }>
  >([]);
  const [paysheetOrg, setPaysheetOrg] = useState<PaysheetOrg | null>(null);
  const [paysheetDownloadingId, setPaysheetDownloadingId] = useState<string | null>(null);

  const allowanceTypesTotalPages = Math.max(
    1,
    Math.ceil(allowanceTypes.length / ALLOWANCE_TYPES_PAGE_SIZE),
  );
  const pagedAllowanceTypes = useMemo(() => {
    const start = (allowanceTypesPage - 1) * ALLOWANCE_TYPES_PAGE_SIZE;
    return allowanceTypes.slice(start, start + ALLOWANCE_TYPES_PAGE_SIZE);
  }, [allowanceTypes, allowanceTypesPage]);

  // ─── Load config ────────────────────────────────────────────────────────────
  const fetchConfig = useCallback(async () => {
    const res = await configApi.execute<PayrollConfig>('/payroll/config', { method: 'GET', silent: true });
    if (res?.data) {
      // Coerce DECIMAL columns that come back as strings from the API
      const d = res.data;
      const normalized: PayrollConfig = {
        ...d,
        commissionEnabled: (d as { commissionEnabled?: boolean }).commissionEnabled !== false,
        basicRateValue: Number(d.basicRateValue),
        minimumSalesThreshold: Number(d.minimumSalesThreshold),
        standardWorkingDaysPerMonth: Number(d.standardWorkingDaysPerMonth),
        workingHoursPerDay: Number(d.workingHoursPerDay),
        overtimeRateMultiplier: Number(d.overtimeRateMultiplier),
        payMode:
          d.payMode === 'HOURLY' || d.payMode === 'FULL_BASIC' || d.payMode === 'DAY_PRORATED'
            ? d.payMode
            : 'DAY_PRORATED',
        unusedLeaveEncashmentEnabled: d.unusedLeaveEncashmentEnabled === true,
        unusedLeaveEncashmentRate: Number(d.unusedLeaveEncashmentRate ?? 0),
        unusedLeaveEncashmentFloorDays: Math.max(
          0,
          Math.min(31, Number(d.unusedLeaveEncashmentFloorDays ?? 0) || 0),
        ),
        basicDeductionPercent: Number(d.basicDeductionPercent ?? 0),
        reimburseBasicCutAsBonus: d.reimburseBasicCutAsBonus === true,
      };
      setConfig(normalized);
      setConfigDraft(normalized);
    }
  }, []);

  const fetchRuns = useCallback(async () => {
    setRunsLoading(true);
    const res = await runsApi.execute<PayrollRun[]>('/payroll/runs', { method: 'GET', silent: true });
    setRunsLoading(false);
    if (res?.data) setRuns(res.data);
  }, []);

  const fetchAllowanceTypes = useCallback(async () => {
    const res = await allowanceApi.execute('/payroll/allowance-types?includeInactive=true', {
      method: 'GET',
      silent: true,
    });
    if (res?.data) {
      const rows = (res.data as AllowanceType[]).map((t) => ({
        ...t,
        defaultAmount: Number(t.defaultAmount),
        maxLeaveDaysToQualify:
          t.maxLeaveDaysToQualify == null || t.maxLeaveDaysToQualify === ('' as unknown)
            ? null
            : Number(t.maxLeaveDaysToQualify),
      }));
      setAllowanceTypes(rows);
      setAllowanceTypesPage((p) => {
        const pages = Math.max(1, Math.ceil(rows.length / ALLOWANCE_TYPES_PAGE_SIZE));
        return Math.min(p, pages);
      });
    }
  }, []);

  const loadPaysheetOrg = useCallback(async () => {
    if (paysheetOrg) return paysheetOrg;
    const res = await configApi.execute('/business', { method: 'GET', silent: true });
    if (res?.data) {
      const d = res.data as {
        name?: string;
        logo?: string;
        address?: string;
        telephone?: string;
        email?: string;
        website?: string;
        taxId?: string;
        city?: string;
        district?: string;
        postalCode?: string;
      };
      const org: PaysheetOrg = {
        name: d.name || 'Organization',
        logo: d.logo || null,
        address: d.address || null,
        telephone: d.telephone || null,
        email: d.email || null,
        website: d.website || null,
        taxId: d.taxId || null,
        city: d.city || null,
        district: d.district || null,
        postalCode: d.postalCode || null,
      };
      setPaysheetOrg(org);
      return org;
    }
    return { name: 'Organization' } as PaysheetOrg;
  }, [paysheetOrg]);

  const fetchStaffRates = useCallback(async () => {
    setStaffRatesLoading(true);
    const res = await staffRatesApi.execute<StaffRateRow[] | { data: StaffRateRow[] }>('/payroll/staff-rates', { method: 'GET', silent: true });
    setStaffRatesLoading(false);
    if (res?.data) {
      const rows = Array.isArray(res.data) ? res.data : res.data.data ?? [];
      setStaffRates(rows);
      setStaffRatesPage((p) => {
        const pages = Math.max(1, Math.ceil(rows.length / STAFF_RATES_PAGE_SIZE));
        return Math.min(p, pages);
      });
    }
  }, []);

  const staffRatesTotalPages = Math.max(1, Math.ceil(staffRates.length / STAFF_RATES_PAGE_SIZE));
  const pagedStaffRates = useMemo(() => {
    const start = (staffRatesPage - 1) * STAFF_RATES_PAGE_SIZE;
    return staffRates.slice(start, start + STAFF_RATES_PAGE_SIZE);
  }, [staffRates, staffRatesPage]);

  useEffect(() => {
    fetchConfig();
    fetchRuns();
    fetchStaffRates();
    fetchAllowanceTypes();
  }, []);

  // ─── Save config ─────────────────────────────────────────────────────────────
  const saveConfig = async () => {
    setConfigSaving(true);
    const res = await configApi.execute<PayrollConfig>('/payroll/config', { method: 'PATCH', data: configDraft });
    setConfigSaving(false);
    if (res?.success !== false) {
      toast.success('Payroll config saved');
      fetchConfig();
    }
  };

  const saveAllowanceType = async () => {
    if (!allowanceForm.name.trim()) {
      toast.error('Name is required');
      return;
    }
    if (!editingAllowanceId && !allowanceForm.code.trim()) {
      toast.error('Code and name are required');
      return;
    }
    const payload = {
      name: allowanceForm.name.trim(),
      defaultAmount: Number(allowanceForm.defaultAmount) || 0,
      linkToLeaveUsage: allowanceForm.linkToLeaveUsage,
      maxLeaveDaysToQualify:
        allowanceForm.linkToLeaveUsage && allowanceForm.maxLeaveDaysToQualify.trim() !== ''
          ? Number(allowanceForm.maxLeaveDaysToQualify)
          : null,
    };
    setAllowanceSaving(true);
    const res = editingAllowanceId
      ? await allowanceApi.execute(`/payroll/allowance-types/${editingAllowanceId}`, {
          method: 'PATCH',
          data: payload,
        })
      : await allowanceApi.execute('/payroll/allowance-types', {
          method: 'POST',
          data: {
            code: allowanceForm.code.trim(),
            ...payload,
          },
        });
    setAllowanceSaving(false);
    if (res?.success !== false) {
      toast.success(editingAllowanceId ? 'Allowance type updated' : 'Allowance type created');
      resetAllowanceForm();
      fetchAllowanceTypes();
    }
  };

  const toggleAllowanceActive = async (row: AllowanceType) => {
    const res = await allowanceApi.execute(`/payroll/allowance-types/${row.id}`, {
      method: 'PATCH',
      data: { isActive: !row.isActive },
    });
    if (res?.success !== false) {
      toast.success(row.isActive ? 'Allowance deactivated' : 'Allowance activated');
      fetchAllowanceTypes();
    }
  };

  const monthStartIso = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  };

  const loadStaffAssignedAllowances = async (staffUuid: string) => {
    const res = await allowanceApi.execute(`/payroll/staff/${staffUuid}/allowances`, {
      method: 'GET',
      silent: true,
    });
    const rows = (res?.data as typeof staffAssignedAllowances) || [];
    setStaffAssignedAllowances(Array.isArray(rows) ? rows : []);
  };

  const openStaffAllowance = (staff: StaffRateRow['staff']) => {
    setEditingStaff(staff);
    const first = allowanceTypes.find((t) => t.isActive);
    setStaffAllowanceForm({
      staffId: staff.id,
      allowanceTypeId: first?.id ?? '',
      amount: first ? String(first.defaultAmount) : '',
      effectiveFrom: monthStartIso(),
    });
    void loadStaffAssignedAllowances(staff.id);
    setStaffAllowanceModalOpen(true);
  };

  const scrollToAssignCard = () => {
    window.setTimeout(() => {
      assignAllowanceCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  /** Prefill the Assign card for a type (optionally a staff) — used for assign / re-assign. */
  const prepareAssignFromType = (type: AllowanceType, staff?: StaffRateRow['staff'] | null) => {
    setStaffAllowanceForm({
      staffId: staff?.id ?? '',
      allowanceTypeId: type.id,
      amount: String(type.defaultAmount ?? 0),
      effectiveFrom: monthStartIso(),
    });
    if (staff) {
      setEditingStaff(staff);
      void loadStaffAssignedAllowances(staff.id);
    } else {
      setStaffAssignedAllowances([]);
    }
    scrollToAssignCard();
  };

  const openTypeAssignments = async (type: AllowanceType) => {
    setTypeAssignmentsFor(type);
    setTypeAssignmentsOpen(true);
    setTypeAssignmentsLoading(true);
    const res = await allowanceApi.execute(`/payroll/allowance-types/${type.id}/assignments`, {
      method: 'GET',
      silent: true,
    });
    setTypeAssignmentsLoading(false);
    const rows = (res?.data as typeof typeAssignments) || [];
    setTypeAssignments(Array.isArray(rows) ? rows : []);
  };

  const reassignFromTypeRow = (assignment: (typeof typeAssignments)[number]) => {
    if (!typeAssignmentsFor || !assignment.staff) return;
    prepareAssignFromType(typeAssignmentsFor, {
      id: assignment.staff.id,
      staffId: assignment.staff.staffId,
      user: assignment.staff.user,
    });
    setStaffAllowanceForm((f) => ({
      ...f,
      amount: String(assignment.amount ?? typeAssignmentsFor.defaultAmount),
    }));
    setTypeAssignmentsOpen(false);
    toast('Update amount / effective date and click Assign to re-assign', { icon: 'ℹ️' });
  };

  /** Reverse-calc post-cut earned basic from net. Only subtract bonus amounts that are in net (EPF rebound), not separate commission stored in bonuses for display. */
  const earnedBasicFromPayslip = (p: Payslip) => {
    const commissionInNet = p.addCommissionToBasic ? Number(p.commissionEarned ?? 0) : 0;
    const bonuses = Number(p.bonuses ?? 0);
    const commissionInBonuses = p.addCommissionToBasic ? 0 : Number(p.commissionEarned ?? 0);
    const bonusInNet = Math.max(0, Math.round((bonuses - commissionInBonuses) * 100) / 100);
    return (
      Number(p.netPayable ?? 0) -
      commissionInNet -
      Number(p.overtimePay ?? 0) -
      Number(p.allowancesTotal ?? 0) -
      Number(p.unusedLeavePay ?? 0) -
      bonusInNet +
      Number(p.deductions ?? 0)
    );
  };

  const downloadPaysheet = async (p: Payslip) => {
    setPaysheetDownloadingId(p.id);
    try {
      const org = await loadPaysheetOrg();
      const earned = earnedBasicFromPayslip(p);
      await generatePaysheetPdf(org, {
        id: p.id,
        staffName: p.staff?.user?.name ?? 'Staff',
        staffCode: p.staff?.staffId ?? p.staffId,
        runNumber: selectedRun?.runNumber ?? '',
        periodStart: selectedRun?.periodStart ?? '',
        periodEnd: selectedRun?.periodEnd ?? '',
        status: p.status,
        daysWorked: Number(p.daysWorked ?? 0),
        totalWorkingDays: Number(p.totalWorkingDays ?? 0),
        monthlySalary: Number(p.basicSalary ?? 0),
        earnedBasic: earned,
        basicDeductionPercent: Number(
          config?.basicDeductionPercent ?? configDraft.basicDeductionPercent ?? 0,
        ),
        reimburseBasicCutAsBonus:
          (configDraft.reimburseBasicCutAsBonus ?? config?.reimburseBasicCutAsBonus) === true,
        allowancesTotal: Number(p.allowancesTotal ?? 0),
        unusedLeavePay: Number(p.unusedLeavePay ?? 0),
        unusedLeaveDays: p.unusedLeaveDays,
        monthlyLeaveQuota: p.monthlyLeaveQuota,
        monthlyLeaveUsed: p.monthlyLeaveUsed,
        overtimePay: Number(p.overtimePay ?? 0),
        overtimeHours: p.overtimeHours,
        hoursWorked: p.hoursWorked,
        standardHours: p.standardHours,
        commissionEarned: Number(p.commissionEarned ?? 0),
        addCommissionToBasic: !!p.addCommissionToBasic,
        commissionEnabled:
          (configDraft.commissionEnabled ?? config?.commissionEnabled) !== false,
        totalSales: Number(p.totalSales ?? 0),
        bonuses: Number(p.bonuses ?? 0),
        deductions: Number(p.deductions ?? 0),
        netPayable: Number(p.netPayable ?? 0),
        allowancesBreakdown: p.allowancesBreakdown,
      });
    } catch (err) {
      console.error(err);
      toast.error('Could not generate paysheet PDF');
    } finally {
      setPaysheetDownloadingId(null);
    }
  };

  const saveStaffAllowance = async () => {
    const staffUuid = staffAllowanceForm.staffId || editingStaff?.id;
    if (!staffUuid || !staffAllowanceForm.allowanceTypeId) {
      toast.error('Select staff and an allowance type');
      return;
    }
    setStaffAllowanceSaving(true);
    const res = await allowanceApi.execute(`/payroll/staff/${staffUuid}/allowances`, {
      method: 'POST',
      data: {
        allowanceTypeId: staffAllowanceForm.allowanceTypeId,
        amount: Number(staffAllowanceForm.amount) || 0,
        effectiveFrom: staffAllowanceForm.effectiveFrom,
      },
    });
    setStaffAllowanceSaving(false);
    if (res?.success !== false) {
      toast.success('Allowance assigned to staff — re-run payroll to see it on the payslip');
      await loadStaffAssignedAllowances(staffUuid);
      void fetchStaffRates();
      // Keep modal open so a second type (e.g. SPECIAL) can be assigned too
      const nextType = allowanceTypes.find(
        (t) => t.isActive && t.id !== staffAllowanceForm.allowanceTypeId,
      );
      if (nextType) {
        setStaffAllowanceForm((f) => ({
          ...f,
          allowanceTypeId: nextType.id,
          amount: String(nextType.defaultAmount),
        }));
      }
    }
  };

  // ─── Run Payroll ──────────────────────────────────────────────────────────────
  const handleRunPayroll = async () => {
    if (!runPayrollForm.periodStart || !runPayrollForm.periodEnd) {
      toast.error('Please select period start and end dates');
      return;
    }
    if (runPayrollForm.periodEnd < runPayrollForm.periodStart) {
      toast.error('Period end must be on or after period start');
      return;
    }
    setRunPayrollLoading(true);
    const res = await runPayrollApi.execute('/payroll/runs', { method: 'POST', data: runPayrollForm });
    setRunPayrollLoading(false);
    if (res?.success !== false) {
      // The backend explains a zero-value run (no salary rate, no attendance).
      // Without this the user just sees 0.00 everywhere and no reason why.
      const warnings: string[] = (res as { warnings?: string[] } | null)?.warnings ?? [];
      setRunWarnings(warnings);
      if (warnings.length > 0) {
        toast(warnings[0], { icon: '⚠️', duration: 8000 });
      } else {
        toast.success('Payroll run created');
      }
      fetchRuns();
      fetchStaffRates();
    }
  };

  // ─── Confirm / Lock ───────────────────────────────────────────────────────────
  const confirmRun = async (run: PayrollRun) => {
    const res = await runsApi.execute(`/payroll/runs/${run.id}/confirm`, { method: 'POST', data: {} });
    if (res?.success !== false) { toast.success('Payroll confirmed'); fetchRuns(); }
  };

  const lockRun = async (run: PayrollRun) => {
    const res = await runsApi.execute(`/payroll/runs/${run.id}/lock`, { method: 'POST', data: {} });
    if (res?.success !== false) { toast.success('Payroll locked'); fetchRuns(); }
  };

  const unlockRun = async (run: PayrollRun) => {
    const ok = window.confirm(
      `Unlock ${run.runNumber}? It will return to draft so you can re-run payroll or confirm again.`,
    );
    if (!ok) return;
    const res = await runsApi.execute(`/payroll/runs/${run.id}/unlock`, { method: 'POST', data: {} });
    if (res?.success !== false) {
      toast.success('Payroll unlocked — now draft. Re-run payroll for the same period if figures need updating.');
      fetchRuns();
    }
  };

  const deleteRun = async (run: PayrollRun) => {
    if (run.status !== 'draft') {
      toast.error('Unlock to draft first, then delete');
      return;
    }
    const ok = window.confirm(
      `Delete ${run.runNumber} (${run.periodStart} → ${run.periodEnd})?\nAll payslips in this run will be removed. You can Run Payroll again for the same dates.`,
    );
    if (!ok) return;
    setHistoryActionId(run.id);
    const res = await runsApi.execute(`/payroll/runs/${run.id}`, { method: 'DELETE', data: {} });
    setHistoryActionId(null);
    if (res?.success !== false) {
      toast.success('Payroll run deleted');
      fetchRuns();
    }
  };

  /** Unlock if needed, then recalculate the same period with current rates/allowances. */
  const recalculateRun = async (run: PayrollRun) => {
    const ok = window.confirm(
      `Recalculate ${run.runNumber} for ${run.periodStart} → ${run.periodEnd}?\nUses current staff rates, allowances, and attendance.`,
    );
    if (!ok) return;
    setHistoryActionId(run.id);
    if (run.status === 'locked' || run.status === 'confirmed') {
      const unlocked = await runsApi.execute(`/payroll/runs/${run.id}/unlock`, {
        method: 'POST',
        data: {},
        silent: true,
      });
      if (unlocked?.success === false) {
        setHistoryActionId(null);
        return;
      }
    }
    const res = await runPayrollApi.execute('/payroll/runs', {
      method: 'POST',
      data: {
        periodStart: run.periodStart,
        periodEnd: run.periodEnd,
        notes: `Recalculated from history (${run.runNumber})`,
      },
    });
    setHistoryActionId(null);
    if (res?.success !== false) {
      const warnings: string[] = (res as { warnings?: string[] } | null)?.warnings ?? [];
      setRunWarnings(warnings);
      if (warnings.length > 0) toast(warnings[0], { icon: '⚠️', duration: 8000 });
      else toast.success('Payroll recalculated');
      fetchRuns();
      fetchStaffRates();
    }
  };

  // ─── Staff Rates ─────────────────────────────────────────────────────────────
  const openRateModal = (row: StaffRateRow) => {
    setEditingStaff(row.staff);
    setRateForm({
      basicSalary: row.currentRate ? String(row.currentRate.basicSalary) : '',
      commissionMode: row.currentRate?.commissionMode ?? '',
      rateValue: row.currentRate?.rateValue != null ? String(row.currentRate.rateValue) : '',
      effectiveFrom: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setRateModalOpen(true);
  };

  const handleSaveRate = async () => {
    if (!editingStaff || !rateForm.basicSalary || !rateForm.effectiveFrom) {
      toast.error('Basic salary and effective date are required');
      return;
    }
    setRateSaving(true);
    const res = await setRateApi.execute(`/payroll/staff/${editingStaff.id}/rates`, {
      method: 'POST',
      data: {
        basicSalary: Number(rateForm.basicSalary),
        commissionMode: rateForm.commissionMode || undefined,
        rateValue: rateForm.rateValue ? Number(rateForm.rateValue) : undefined,
        effectiveFrom: rateForm.effectiveFrom,
        notes: rateForm.notes || undefined,
      },
    });
    setRateSaving(false);
    if (res?.success !== false) {
      toast.success('Rate saved');
      setRateModalOpen(false);
      fetchStaffRates();
    }
  };

  // ─── View Payslips ────────────────────────────────────────────────────────────
  const viewPayslips = async (run: PayrollRun) => {
    setSelectedRun(run);
    const res = await payslipsApi.execute(`/payroll/runs/${run.id}/payslips`, { method: 'GET', silent: true });
    if (res?.data) setPayslips(res.data);
    setPayslipModalOpen(true);
  };

  const fmt = (n: number | string | undefined) =>
    Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payroll Management</h1>
          <p className="text-gray-500 text-sm mt-1">Configure salary rates, run payroll, and manage payslips</p>
        </div>
      </div>

      <Tabs value={payrollTab} onValueChange={setPayrollTab}>
        <div className="overflow-x-auto -mx-3 px-3 sm:mx-0 sm:px-0">
        <TabsList className="w-max min-w-full sm:w-auto">
          <TabsTrigger value="config"><Settings className="h-4 w-4 mr-2" />Config</TabsTrigger>
          <TabsTrigger value="allowances"><DollarSign className="h-4 w-4 mr-2" />Allowances</TabsTrigger>
          <TabsTrigger value="rates"><UserCog className="h-4 w-4 mr-2" />Staff Rates</TabsTrigger>
          <TabsTrigger value="run"><Play className="h-4 w-4 mr-2" />Run Payroll</TabsTrigger>
          <TabsTrigger value="history"><DollarSign className="h-4 w-4 mr-2" />History</TabsTrigger>
        </TabsList>
        </div>

        {/* ── Config Tab ── */}
        <TabsContent value="config" className="mt-4">
          {config && (
            <Card>
              <CardHeader><CardTitle>Global Payroll Settings</CardTitle></CardHeader>
              <CardContent className="space-y-6 max-w-xl">
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <Label>Pay Sales Commission</Label>
                    <p className="text-xs text-gray-500">
                      Turn off if this organization does not pay commission. Only completed POS sales and
                      delivered courier orders are counted.
                    </p>
                  </div>
                  <Switch
                    checked={configDraft.commissionEnabled ?? config.commissionEnabled}
                    onCheckedChange={v => setConfigDraft(d => ({ ...d, commissionEnabled: v }))}
                  />
                </div>

                {(configDraft.commissionEnabled ?? config.commissionEnabled) && (<>
                <div className="space-y-1">
                  <Label>Commission Mode</Label>
                  <Select
                    value={configDraft.commissionMode ?? config.commissionMode}
                    onValueChange={v => setConfigDraft(d => ({ ...d, commissionMode: v as 'fixed' | 'percentage' }))}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fixed">Fixed (per sale)</SelectItem>
                      <SelectItem value="percentage">Percentage</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label>Commission Rate Value</Label>
                  <Input
                    type="number"
                    value={configDraft.basicRateValue ?? config.basicRateValue}
                    onChange={e => setConfigDraft(d => ({ ...d, basicRateValue: parseFloat(e.target.value) }))}
                  />
                  <p className="text-xs text-gray-500">
                    {(configDraft.commissionMode ?? config.commissionMode) === 'fixed'
                      ? 'Amount per completed / delivered sale'
                      : 'Percentage of the value of completed / delivered sales'}
                  </p>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Add Commission to Basic Salary</Label>
                    <p className="text-xs text-gray-500">If OFF, commission is paid separately (shown as bonus)</p>
                  </div>
                  <Switch
                    checked={configDraft.addToBasicSalary ?? config.addToBasicSalary}
                    onCheckedChange={v => setConfigDraft(d => ({ ...d, addToBasicSalary: v }))}
                  />
                </div>
                </>)}

                <div className="space-y-1 max-w-xl">
                  <Label>Pay mode (how basic salary is calculated)</Label>
                  <Select
                    value={configDraft.payMode ?? config.payMode ?? 'DAY_PRORATED'}
                    onValueChange={(v) =>
                      setConfigDraft((d) => ({
                        ...d,
                        payMode: v as PayrollConfig['payMode'],
                      }))
                    }
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DAY_PRORATED">
                        Day prorated — attendance / leave can cut basic
                      </SelectItem>
                      <SelectItem value="HOURLY">Hourly — pay from clock hours</SelectItem>
                      <SelectItem value="FULL_BASIC">
                        Full basic — attendance does not cut basic
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-500">
                    Full basic always pays the staff rate. Attendance and leave are still
                    recorded and used for leave-linked allowances (qualify limit) and unused
                    leave encashment — not to reduce basic.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label>Min Sales Threshold</Label>
                    <Input
                      type="number"
                      value={configDraft.minimumSalesThreshold ?? config.minimumSalesThreshold}
                      onChange={e => setConfigDraft(d => ({ ...d, minimumSalesThreshold: parseInt(e.target.value) }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Working Days / Month</Label>
                    <Input
                      type="number"
                      value={configDraft.standardWorkingDaysPerMonth ?? config.standardWorkingDaysPerMonth}
                      onChange={e => setConfigDraft(d => ({ ...d, standardWorkingDaysPerMonth: parseInt(e.target.value) }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Working Hours / Day</Label>
                    <Input
                      type="number"
                      value={configDraft.workingHoursPerDay ?? config.workingHoursPerDay}
                      onChange={e => setConfigDraft(d => ({ ...d, workingHoursPerDay: parseFloat(e.target.value) }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Overtime Multiplier</Label>
                    <Input
                      type="number"
                      step="0.5"
                      value={configDraft.overtimeRateMultiplier ?? config.overtimeRateMultiplier}
                      onChange={e => setConfigDraft(d => ({ ...d, overtimeRateMultiplier: parseFloat(e.target.value) }))}
                    />
                  </div>
                </div>

                <div className="rounded-lg border p-3 space-y-3">
                  <div className="space-y-1">
                    <Label>Cut % from earned basic (optional)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step="0.01"
                      value={configDraft.basicDeductionPercent ?? config.basicDeductionPercent ?? 0}
                      onChange={(e) =>
                        setConfigDraft((d) => ({
                          ...d,
                          basicDeductionPercent: Math.min(
                            100,
                            Math.max(0, parseFloat(e.target.value) || 0),
                          ),
                        }))
                      }
                    />
                    <p className="text-xs text-gray-500">
                      Organization-wide. Example: 10 → staff earn 90% of basic. Allowances and
                      unused-leave pay are added after this cut. Use 0 for no cut. Shown as EPF on
                      the paysheet PDF.
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <Label>Show cut as EPF and add same amount as Bonus</Label>
                      <p className="text-xs text-gray-500">
                        For orgs that need separate lines only. Example: basic 10,000 + 10% → EPF
                        −1,000 and Bonus +1,000; net for basic stays 10,000.
                      </p>
                    </div>
                    <Switch
                      checked={
                        configDraft.reimburseBasicCutAsBonus ??
                        config.reimburseBasicCutAsBonus ??
                        false
                      }
                      onCheckedChange={(v) =>
                        setConfigDraft((d) => ({ ...d, reimburseBasicCutAsBonus: v }))
                      }
                    />
                  </div>
                </div>

                <div className="rounded-lg border p-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Pay unused monthly leave</Label>
                      <p className="text-xs text-gray-500">
                        Opt-in for organizations that cash out unused monthly leave days (requires leave monthly mode).
                      </p>
                    </div>
                    <Switch
                      checked={configDraft.unusedLeaveEncashmentEnabled ?? config.unusedLeaveEncashmentEnabled}
                      onCheckedChange={v => setConfigDraft(d => ({ ...d, unusedLeaveEncashmentEnabled: v }))}
                    />
                  </div>
                  {(configDraft.unusedLeaveEncashmentEnabled ?? config.unusedLeaveEncashmentEnabled) && (
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <Label>Rate per unused leave day</Label>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          value={configDraft.unusedLeaveEncashmentRate ?? config.unusedLeaveEncashmentRate}
                          onChange={e =>
                            setConfigDraft(d => ({
                              ...d,
                              unusedLeaveEncashmentRate: parseFloat(e.target.value) || 0,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Pay unused leave only if leave used ≤ this</Label>
                        <Input
                          type="number"
                          min={0}
                          max={31}
                          step={1}
                          value={
                            configDraft.unusedLeaveEncashmentFloorDays ??
                            config.unusedLeaveEncashmentFloorDays ??
                            0
                          }
                          onChange={(e) =>
                            setConfigDraft((d) => ({
                              ...d,
                              unusedLeaveEncashmentFloorDays: Math.min(
                                31,
                                Math.max(0, parseInt(e.target.value, 10) || 0),
                              ),
                            }))
                          }
                        />
                        <p className="text-xs text-gray-500">
                          Example: set 4, monthly quota 5 → leave used 0–4 gets 1 unused day × rate;
                          leave used 5 or more gets 0. Quota 6 + floor 4 → used ≤4 gets 2 days; used
                          5+ gets 0. Use 0 for classic quota − used.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <Button onClick={saveConfig} disabled={configSaving}>
                  {configSaving ? 'Saving...' : 'Save Settings'}
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ── Allowances Tab ── */}
        <TabsContent value="allowances" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{editingAllowanceId ? 'Edit allowance type' : 'Create allowance type'}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-3xl">
              <div className="space-y-1">
                <Label>Code</Label>
                <Input
                  value={allowanceForm.code}
                  onChange={(e) => setAllowanceForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                  placeholder="TRANSPORT"
                  disabled={!!editingAllowanceId}
                />
                {editingAllowanceId && (
                  <p className="text-xs text-gray-500">Code cannot be changed after create</p>
                )}
              </div>
              <div className="space-y-1">
                <Label>Name</Label>
                <Input
                  value={allowanceForm.name}
                  onChange={(e) => setAllowanceForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Transport allowance"
                />
              </div>
              <div className="space-y-1">
                <Label>Default amount</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={allowanceForm.defaultAmount}
                  onChange={(e) => setAllowanceForm((f) => ({ ...f, defaultAmount: e.target.value }))}
                />
              </div>
              <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <Label>Link to leave usage</Label>
                  <p className="text-xs text-gray-500">Only pay when leave used is within the limit below</p>
                </div>
                <Switch
                  checked={allowanceForm.linkToLeaveUsage}
                  onCheckedChange={(v) => setAllowanceForm((f) => ({ ...f, linkToLeaveUsage: v }))}
                />
              </div>
              {allowanceForm.linkToLeaveUsage && (
                <div className="space-y-1 sm:col-span-2">
                  <Label>Max leave days to still get this allowance</Label>
                  <Input
                    type="number"
                    min={0}
                    max={31}
                    step={0.5}
                    value={allowanceForm.maxLeaveDaysToQualify}
                    onChange={(e) =>
                      setAllowanceForm((f) => ({ ...f, maxLeaveDaysToQualify: e.target.value }))
                    }
                    placeholder="e.g. 4  leave empty to use monthly leave quota"
                  />
                  <p className="text-xs text-gray-500">
                    Example: leave entitlement 8, set 4 → staff get this allowance only if they took ≤ 4 days.
                    Leave empty to use the full monthly leave quota.
                  </p>
                </div>
              )}
              <div className="sm:col-span-2 flex flex-wrap gap-2">
                <Button onClick={() => void saveAllowanceType()} disabled={allowanceSaving}>
                  {allowanceSaving
                    ? 'Saving…'
                    : editingAllowanceId
                      ? 'Save changes'
                      : 'Create allowance'}
                </Button>
                {editingAllowanceId && (
                  <Button type="button" variant="outline" onClick={resetAllowanceForm} disabled={allowanceSaving}>
                    Cancel
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <div ref={assignAllowanceCardRef}>
          <Card>
            <CardHeader>
              <CardTitle>Assign allowance to staff</CardTitle>
              <p className="text-xs text-gray-500 font-normal">
                Types above are only templates. Each staff must be assigned here (or via Staff Rates →
                Assign allowance). Leave-linked types pay only when leave used ≤ qualify days.
                Re-assign from the types table Actions column to update amount / effective date.
              </p>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-3xl">
              <div className="space-y-1">
                <Label>Staff</Label>
                <Select
                  value={staffAllowanceForm.staffId || undefined}
                  onValueChange={(v) => {
                    const row = staffRates.find((r) => r.staff.id === v);
                    if (row) setEditingStaff(row.staff);
                    setStaffAllowanceForm((f) => ({ ...f, staffId: v }));
                    void loadStaffAssignedAllowances(v);
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="Select staff" /></SelectTrigger>
                  <SelectContent>
                    {staffRates.map((r) => (
                      <SelectItem key={r.staff.id} value={r.staff.id}>
                        {r.staff.user?.name ?? r.staff.staffId} ({r.staff.staffId})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Allowance type</Label>
                <Select
                  value={staffAllowanceForm.allowanceTypeId || undefined}
                  onValueChange={(v) => {
                    const t = allowanceTypes.find((x) => x.id === v);
                    setStaffAllowanceForm((f) => ({
                      ...f,
                      allowanceTypeId: v,
                      amount: t ? String(t.defaultAmount) : f.amount,
                    }));
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    {allowanceTypes.filter((t) => t.isActive).map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name} ({t.code})
                        {t.linkToLeaveUsage
                          ? ` · leave ≤ ${t.maxLeaveDaysToQualify ?? 'quota'}`
                          : ' · always'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Amount</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={staffAllowanceForm.amount}
                  onChange={(e) => setStaffAllowanceForm((f) => ({ ...f, amount: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label>Effective from</Label>
                <Input
                  type="date"
                  value={staffAllowanceForm.effectiveFrom}
                  onChange={(e) =>
                    setStaffAllowanceForm((f) => ({ ...f, effectiveFrom: e.target.value }))
                  }
                />
              </div>
              {staffAllowanceForm.staffId && staffAssignedAllowances.length > 0 && (
                <div className="sm:col-span-2 rounded-md border bg-slate-50 px-3 py-2 text-xs text-gray-700 space-y-1">
                  <p className="font-semibold">Currently assigned</p>
                  {staffAssignedAllowances.map((a) => (
                    <p key={a.id}>
                      {a.allowanceType?.name ?? a.allowanceType?.code ?? 'Allowance'}:{' '}
                      {formatMoneyAmount(Number(a.amount))} from {String(a.effectiveFrom).slice(0, 10)}
                    </p>
                  ))}
                </div>
              )}
              <div className="sm:col-span-2">
                <Button
                  onClick={() => void saveStaffAllowance()}
                  disabled={staffAllowanceSaving || !staffAllowanceForm.staffId}
                >
                  {staffAllowanceSaving ? 'Saving…' : 'Assign / Re-assign'}
                </Button>
              </div>
            </CardContent>
          </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Allowance types</CardTitle>
              <Button size="sm" variant="outline" onClick={() => void fetchAllowanceTypes()}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Default</TableHead>
                    <TableHead>Leave-linked</TableHead>
                    <TableHead>Qualify ≤ days</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allowanceTypes.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-sm text-gray-400 py-8">
                        No allowance types yet
                      </TableCell>
                    </TableRow>
                  )}
                  {pagedAllowanceTypes.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-mono text-xs">{t.code}</TableCell>
                      <TableCell>{t.name}</TableCell>
                      <TableCell>{formatMoneyAmount(Number(t.defaultAmount))}</TableCell>
                      <TableCell>{t.linkToLeaveUsage ? 'Yes' : 'No'}</TableCell>
                      <TableCell>
                        {t.linkToLeaveUsage
                          ? t.maxLeaveDaysToQualify != null
                            ? String(t.maxLeaveDaysToQualify)
                            : 'Monthly quota'
                          : '—'}
                      </TableCell>
                      <TableCell>
                        <Badge className={t.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}>
                          {t.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-2 justify-end">
                          {t.isActive && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => prepareAssignFromType(t)}
                                title="Prefill assign form with this type"
                              >
                                <UserPlus className="h-3.5 w-3.5 mr-1" />
                                Assign
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => void openTypeAssignments(t)}
                                title="View staff who have this allowance and re-assign"
                              >
                                <Users className="h-3.5 w-3.5 mr-1" />
                                Assigned
                              </Button>
                            </>
                          )}
                          <Button size="sm" variant="outline" onClick={() => startEditAllowance(t)}>
                            <Pencil className="h-3.5 w-3.5 mr-1" />
                            Edit
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => void toggleAllowanceActive(t)}>
                            {t.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {allowanceTypes.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-sm text-gray-600">
                  <span>
                    Page {allowanceTypesPage} of {allowanceTypesTotalPages}
                    <span className="text-gray-400 ml-2">
                      ({allowanceTypes.length} type{allowanceTypes.length === 1 ? '' : 's'})
                    </span>
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={allowanceTypesPage <= 1}
                      onClick={() => setAllowanceTypesPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={allowanceTypesPage >= allowanceTypesTotalPages}
                      onClick={() =>
                        setAllowanceTypesPage((p) => Math.min(allowanceTypesTotalPages, p + 1))
                      }
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Staff Rates Tab ── */}
        <TabsContent value="rates" className="mt-4">
          <Card>
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle>Staff Salary Rates</CardTitle>
              <p className="text-xs text-gray-500 font-normal mt-1">
                Allowances only pay when assigned to the staff (Assign allowance). Creating an
                allowance type alone does not add it to a payslip.
              </p>
              <Button size="sm" variant="outline" onClick={fetchStaffRates}><RefreshCw className="h-4 w-4" /></Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Staff</TableHead>
                    <TableHead>Basic Salary</TableHead>
                    <TableHead>Assigned allowances</TableHead>
                    <TableHead>Commission Mode</TableHead>
                    <TableHead>Rate Value</TableHead>
                    <TableHead>Effective From</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staffRatesLoading ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-gray-400">Loading…</TableCell></TableRow>
                  ) : staffRates.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-gray-400">No staff found</TableCell></TableRow>
                  ) : pagedStaffRates.map(row => {
                    const allowances = row.currentAllowances ?? [];
                    return (
                    <TableRow key={row.staff.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{row.staff.user?.name ?? ' '}</p>
                          <p className="text-xs text-gray-500">{row.staff.staffId}</p>
                        </div>
                      </TableCell>
                      <TableCell>{row.currentRate ? fmt(row.currentRate.basicSalary) : <span className="text-gray-400 text-xs">Not set</span>}</TableCell>
                      <TableCell className="max-w-[220px]">
                        {allowances.length === 0 ? (
                          <span className="text-xs text-gray-400">None assigned</span>
                        ) : (
                          <ul className="space-y-1">
                            {allowances.map((a) => (
                              <li key={a.id} className="text-xs leading-snug">
                                <span className="font-medium text-gray-800">{a.name}</span>
                                <span className="text-gray-600"> · {fmt(a.amount)}</span>
                                <span className="block text-[10px] text-gray-400">
                                  from {String(a.effectiveFrom).slice(0, 10)}
                                  {a.linkToLeaveUsage ? ' · leave-linked' : ''}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </TableCell>
                      <TableCell>{row.currentRate?.commissionMode ?? ' '}</TableCell>
                      <TableCell>{row.currentRate?.rateValue != null ? fmt(row.currentRate.rateValue) : ' '}</TableCell>
                      <TableCell>{row.currentRate?.effectiveFrom ?? ' '}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" onClick={() => openRateModal(row)}>Edit Rate</Button>
                          {allowanceTypes.some((t) => t.isActive) && (
                            <Button size="sm" variant="outline" onClick={() => openStaffAllowance(row.staff)}>
                              {allowances.length > 0 ? 'Re-assign / Add' : 'Assign allowance'}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {staffRates.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-sm text-gray-600">
                  <span>
                    Page {staffRatesPage} of {staffRatesTotalPages}
                    <span className="text-gray-400 ml-2">
                      ({staffRates.length} staff)
                    </span>
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={staffRatesPage <= 1}
                      onClick={() => setStaffRatesPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={staffRatesPage >= staffRatesTotalPages}
                      onClick={() =>
                        setStaffRatesPage((p) => Math.min(staffRatesTotalPages, p + 1))
                      }
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Run Payroll Tab ── */}
        <TabsContent value="run" className="mt-4">
          <Card className="max-w-xl">
            <CardHeader><CardTitle>Generate Payroll Run</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Period Start</Label>
                  <Input type="date" value={runPayrollForm.periodStart} onChange={e => setRunPayrollForm(f => ({ ...f, periodStart: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label>Period End</Label>
                  <Input type="date" value={runPayrollForm.periodEnd} onChange={e => setRunPayrollForm(f => ({ ...f, periodEnd: e.target.value }))} />
                </div>
              </div>
              <p className="text-xs text-gray-500">
                Monthly leave quota and leave used for allowances / unused-leave pay use the
                <strong> calendar month of Period Start</strong> (e.g. 15 Sep → 15 Oct counts
                September leave and September&apos;s map, not October).
              </p>
              <div className="space-y-1">
                <Label>Notes (optional)</Label>
                <Input value={runPayrollForm.notes} onChange={e => setRunPayrollForm(f => ({ ...f, notes: e.target.value }))} placeholder="e.g. Monthly payroll for April 2026" />
              </div>

              {/* Catch the invalid period before it reaches the server   a run
                  whose end precedes its start matches no attendance and quietly
                  produces a page of 0.00 payslips. */}
              {runPayrollForm.periodStart && runPayrollForm.periodEnd &&
                runPayrollForm.periodEnd < runPayrollForm.periodStart && (
                <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
                  Period end is before period start. No attendance would match and every
                  payslip would come out 0.00.
                </div>
              )}

              {/* Salary rates are the number one reason a run comes out empty. */}
              {staffWithoutRate.length > 0 && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  <p className="font-semibold">
                    {staffWithoutRate.length} of {staffRates.length} staff have no salary rate set.
                  </p>
                  <p className="mt-1 text-xs">
                    Their basic pay will be 0.00 no matter how many days they worked. Set it
                    under <strong>Staff Rates</strong> first   {staffWithoutRate.slice(0, 3).join(', ')}
                    {staffWithoutRate.length > 3 ? ` and ${staffWithoutRate.length - 3} more` : ''}.
                  </p>
                </div>
              )}

              <Button
                onClick={handleRunPayroll}
                disabled={
                  runPayrollLoading ||
                  (!!runPayrollForm.periodStart &&
                    !!runPayrollForm.periodEnd &&
                    runPayrollForm.periodEnd < runPayrollForm.periodStart)
                }
                className="w-full"
              >
                <Play className="h-4 w-4 mr-2" />
                {runPayrollLoading ? 'Processing...' : 'Run Payroll'}
              </Button>

              {/* What the last run actually reported. */}
              {runWarnings.length > 0 && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  <p className="font-semibold">The last run needs attention:</p>
                  <ul className="mt-1 list-disc pl-5 space-y-1 text-xs">
                    {runWarnings.map((w, i) => <li key={i}>{w}</li>)}
                  </ul>
                </div>
              )}

              <p className="text-xs text-gray-500">
                This calculates attendance-based salaries and commissions for every staff
                member in the period. A payslip needs two things to be non-zero: a salary
                rate under Staff Rates, and attendance records inside the period.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── History Tab ── */}
        <TabsContent value="history" className="mt-4">
          <Card>
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle>Payroll History</CardTitle>
              <Button size="sm" variant="outline" onClick={fetchRuns}><RefreshCw className="h-4 w-4" /></Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Run #</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Staff</TableHead>
                    <TableHead>Total Payable</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {runsLoading ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-gray-400">Loading...</TableCell></TableRow>
                  ) : runs.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-gray-400">No payroll runs yet</TableCell></TableRow>
                  ) : runs.map(run => (
                    <TableRow key={run.id}>
                      <TableCell className="font-mono font-medium">{run.runNumber}</TableCell>
                      <TableCell>{run.periodStart} → {run.periodEnd}</TableCell>
                      <TableCell><Users className="h-4 w-4 inline mr-1" />{run.staffCount}</TableCell>
                      <TableCell className="font-medium">{'LKR'} {fmt(run.totalPayable)}</TableCell>
                      <TableCell>
                        <Badge className={runStatusBadge[run.status] ?? 'bg-gray-100 text-gray-700'}>
                          {run.status.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <Button size="sm" variant="ghost" onClick={() => viewPayslips(run)}>
                            <ChevronRight className="h-4 w-4" /> View
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={historyActionId === run.id}
                            onClick={() => void recalculateRun(run)}
                            title="Recalculate with current rates & allowances"
                          >
                            <RefreshCw className="h-4 w-4 mr-1" />
                            {historyActionId === run.id ? '…' : 'Recalculate'}
                          </Button>
                          {run.status === 'draft' && (
                            <>
                              <Button size="sm" variant="outline" onClick={() => confirmRun(run)}>
                                <CheckCircle className="h-4 w-4 mr-1" /> Confirm
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-red-700 border-red-200 hover:bg-red-50"
                                disabled={historyActionId === run.id}
                                onClick={() => void deleteRun(run)}
                              >
                                <Trash2 className="h-4 w-4 mr-1" /> Delete
                              </Button>
                            </>
                          )}
                          {run.status === 'confirmed' && (
                            <>
                              <Button size="sm" variant="outline" onClick={() => lockRun(run)}>
                                <Lock className="h-4 w-4 mr-1" /> Lock
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => void unlockRun(run)}>
                                <LockOpen className="h-4 w-4 mr-1" /> Unlock
                              </Button>
                            </>
                          )}
                          {run.status === 'locked' && (
                            <Button size="sm" variant="outline" onClick={() => void unlockRun(run)}>
                              <LockOpen className="h-4 w-4 mr-1" /> Unlock
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Payslips Modal */}
      <Dialog open={payslipModalOpen} onOpenChange={setPayslipModalOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh]  ">
          <DialogHeader>
            <DialogTitle>Payslips   {selectedRun?.runNumber} ({selectedRun?.periodStart} → {selectedRun?.periodEnd})</DialogTitle>
          </DialogHeader>
          {/* A zero payslip has exactly two causes; say which one applies rather
              than leaving a page of 0.00 to interpret. */}
          {payslips.length > 0 && payslips.every((p) => Number(p.netPayable) === 0) && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <p className="font-semibold">Every payslip in this run is 0.00.</p>
              <p className="mt-1 text-xs">
                {payslips.some((p) => Number(p.basicSalary) === 0)
                  ? 'No salary rate is set for these staff   set it under Staff Rates and run payroll again.'
                  : 'No attendance was recorded inside this period   check the period dates.'}
              </p>
            </div>
          )}

          <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Staff</TableHead>
                <TableHead>Days</TableHead>
                <TableHead>Monthly Salary</TableHead>
                <TableHead>Earned basic</TableHead>
                <TableHead>Allowances</TableHead>
                <TableHead>Unused leave</TableHead>
                <TableHead>Net Payable</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Overtime</TableHead>
                <TableHead>Sales</TableHead>
                <TableHead>Commission</TableHead>
                <TableHead>Deductions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Paysheet</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payslips.map(p => {
                // Work back to post-cut earned basic so the row adds up on screen.
                const earned = earnedBasicFromPayslip(p);
                const noRate = Number(p.basicSalary ?? 0) === 0;
                return (
                <TableRow key={p.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{p.staff?.user?.name ?? ' '}</p>
                      <p className="text-xs text-gray-500">{p.staff?.staffId}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    {p.daysWorked}/{p.totalWorkingDays}
                    {!!p.daysIncomplete && (
                      <span
                        className="ml-1 text-xs text-amber-600"
                        title={`${p.daysIncomplete} day(s) with no check-out  hours not recorded`}
                      >
                        ⚠{p.daysIncomplete}
                      </span>
                    )}
                    {(Number(p.monthlyLeaveQuota ?? 0) > 0 || Number(p.monthlyLeaveUsed ?? 0) > 0) && (
                      <p className="text-[10px] text-gray-500">
                        Leave {Number(p.monthlyLeaveUsed ?? 0)}/{Number(p.monthlyLeaveQuota ?? 0)}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    {noRate ? (
                      <span className="text-xs font-medium text-red-600">no rate set</span>
                    ) : (
                      fmt(p.basicSalary)
                    )}
                  </TableCell>
                  <TableCell>{fmt(earned)}</TableCell>
                  <TableCell>
                    <div className="space-y-0.5">
                      <span className={Number(p.allowancesTotal ?? 0) > 0 ? 'font-medium' : 'text-gray-400'}>
                        {fmt(p.allowancesTotal ?? 0)}
                      </span>
                      {(p.allowancesBreakdown ?? []).length > 0 && (
                        <ul className="text-[10px] text-gray-500 leading-snug">
                          {(p.allowancesBreakdown ?? []).map((a) => (
                            <li key={a.typeId || a.code}>
                              {a.applied ? (
                                <>{a.name}: {fmt(a.amount)}</>
                              ) : (
                                <span className="text-amber-700">
                                  {a.name}: skipped — {a.skippedReason ?? 'n/a'}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {Number(p.unusedLeavePay ?? 0) > 0 ? (
                      <span title={`Unused ${p.unusedLeaveDays ?? 0} of quota ${p.monthlyLeaveQuota ?? 0} (used ${p.monthlyLeaveUsed ?? 0})`}>
                        {fmt(p.unusedLeavePay)}
                      </span>
                    ) : (
                      <span className="text-gray-400">0.00</span>
                    )}
                  </TableCell>
                  <TableCell className="font-bold">{fmt(p.netPayable)}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {p.hoursWorked != null ? `${Number(p.hoursWorked).toFixed(1)}h` : '—'}
                    {p.standardHours ? (
                      <span className="text-xs text-gray-400"> / {Number(p.standardHours).toFixed(0)}h</span>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    {Number(p.overtimePay ?? 0) > 0 ? (
                      <span>
                        {fmt(p.overtimePay)}
                        <span className="ml-1 text-xs text-gray-400">
                          {Number(p.overtimeHours ?? 0).toFixed(1)}h
                        </span>
                      </span>
                    ) : (
                      <span className="text-gray-400">0.00</span>
                    )}
                  </TableCell>
                  <TableCell>{p.totalSales}</TableCell>
                  <TableCell>{fmt(p.commissionEarned)}{!p.addCommissionToBasic && <span className="text-xs text-gray-400 ml-1">(sep.)</span>}</TableCell>
                  <TableCell>{fmt(p.deductions)}</TableCell>
                  <TableCell><Badge>{p.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={paysheetDownloadingId === p.id}
                      onClick={() => void downloadPaysheet(p)}
                      title="Download branded paysheet PDF"
                    >
                      {paysheetDownloadingId === p.id ? (
                        '…'
                      ) : (
                        <>
                          <Download className="h-3.5 w-3.5 mr-1" />
                          PDF
                        </>
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
                );
              })}
            </TableBody>
          </Table>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayslipModalOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Allowance type — current assignments / re-assign */}
      <Dialog open={typeAssignmentsOpen} onOpenChange={setTypeAssignmentsOpen}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Assigned — {typeAssignmentsFor?.name ?? 'Allowance'}
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-gray-500">
            Staff currently assigned this type. Re-assign opens the form above with staff and type
            prefilled so you can change amount or effective date.
          </p>
          {typeAssignmentsLoading ? (
            <p className="text-sm text-gray-400 py-6 text-center">Loading…</p>
          ) : typeAssignments.length === 0 ? (
            <div className="rounded-md border border-dashed px-3 py-6 text-center text-sm text-gray-500">
              No active assignments yet.
              {typeAssignmentsFor?.isActive && (
                <div className="mt-3">
                  <Button
                    size="sm"
                    onClick={() => {
                      if (typeAssignmentsFor) prepareAssignFromType(typeAssignmentsFor);
                      setTypeAssignmentsOpen(false);
                    }}
                  >
                    <UserPlus className="h-3.5 w-3.5 mr-1" />
                    Assign to staff
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Staff</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {typeAssignments.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-sm">
                          {a.staff?.user?.name ?? '—'}
                        </p>
                        <p className="text-xs text-gray-500">{a.staff?.staffId}</p>
                      </div>
                    </TableCell>
                    <TableCell>{formatMoneyAmount(Number(a.amount))}</TableCell>
                    <TableCell className="text-xs">
                      {String(a.effectiveFrom).slice(0, 10)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => reassignFromTypeRow(a)}>
                        <RefreshCw className="h-3.5 w-3.5 mr-1" />
                        Re-assign
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setTypeAssignmentsOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Edit Staff Rate Modal ── */}
      <Dialog open={rateModalOpen} onOpenChange={setRateModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Rate   {editingStaff?.user?.name ?? editingStaff?.staffId}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>Basic Salary</Label>
              <Input type="number" min="0" step="0.01" value={rateForm.basicSalary} onChange={e => setRateForm(f => ({ ...f, basicSalary: e.target.value }))} placeholder="0.00" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Commission Mode</Label>
                <Select value={rateForm.commissionMode} onValueChange={v => setRateForm(f => ({ ...f, commissionMode: v }))}>
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fixed">Fixed</SelectItem>
                    <SelectItem value="percentage">Percentage</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Rate Value</Label>
                <Input type="number" min="0" step="0.01" value={rateForm.rateValue} onChange={e => setRateForm(f => ({ ...f, rateValue: e.target.value }))} placeholder="0.00" />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Effective From</Label>
              <Input type="date" value={rateForm.effectiveFrom} onChange={e => setRateForm(f => ({ ...f, effectiveFrom: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label>Notes (optional)</Label>
              <Input value={rateForm.notes} onChange={e => setRateForm(f => ({ ...f, notes: e.target.value }))} placeholder="e.g. Annual raise" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRateModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveRate} disabled={rateSaving}>{rateSaving ? 'Saving…' : 'Save Rate'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={staffAllowanceModalOpen} onOpenChange={setStaffAllowanceModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Assign allowance — {editingStaff?.user?.name ?? editingStaff?.staffId}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {staffAssignedAllowances.length > 0 && (
              <div className="rounded-md border bg-slate-50 px-3 py-2 text-xs text-gray-700 space-y-1">
                <p className="font-semibold">Already assigned</p>
                {staffAssignedAllowances.map((a) => (
                  <p key={a.id}>
                    {a.allowanceType?.name ?? a.allowanceType?.code ?? 'Allowance'}:{' '}
                    {formatMoneyAmount(Number(a.amount))} from {String(a.effectiveFrom).slice(0, 10)}
                  </p>
                ))}
              </div>
            )}
            <div className="space-y-1">
              <Label>Allowance type</Label>
              <Select
                value={staffAllowanceForm.allowanceTypeId}
                onValueChange={(v) => {
                  const t = allowanceTypes.find((x) => x.id === v);
                  setStaffAllowanceForm((f) => ({
                    ...f,
                    allowanceTypeId: v,
                    amount: t ? String(t.defaultAmount) : f.amount,
                  }));
                }}
              >
                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  {allowanceTypes.filter((t) => t.isActive).map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name} ({t.code})
                      {t.linkToLeaveUsage
                        ? ` · leave ≤ ${t.maxLeaveDaysToQualify ?? 'quota'}`
                        : ' · always'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Amount</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={staffAllowanceForm.amount}
                onChange={(e) => setStaffAllowanceForm((f) => ({ ...f, amount: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Effective from</Label>
              <Input
                type="date"
                value={staffAllowanceForm.effectiveFrom}
                onChange={(e) => setStaffAllowanceForm((f) => ({ ...f, effectiveFrom: e.target.value }))}
              />
            </div>
            <p className="text-xs text-gray-500">
              Assign each type separately if the staff should get more than one (e.g. Attendance +
              Special). Then re-run payroll.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStaffAllowanceModalOpen(false)}>Done</Button>
            <Button onClick={() => void saveStaffAllowance()} disabled={staffAllowanceSaving}>
              {staffAllowanceSaving ? 'Saving…' : 'Assign'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
