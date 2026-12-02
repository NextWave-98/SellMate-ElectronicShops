import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Activity, AlertCircle, ArrowRight, Banknote, BookOpen, CalendarDays, CarFront, CheckCircle2, ClipboardList, Clock3, Droplets, Gauge, Layers3, Package, Plane, RefreshCw, ShieldCheck, ShoppingCart, Truck, Users, Wrench } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useBusinessContext } from '../../context/BusinessContext';
import { usePermissions } from '../../hooks/usePermissions';
import useOrgFeatures from '../../hooks/useOrgFeatures';
import { useServiceDashboardData } from '../../hooks/useServiceDashboardData';
import type { DashboardResult } from '../../hooks/useServiceDashboardData';
import { dashboardResources, metricNumber, visibleDashboardSections, visibleDashboardShortcuts } from '../../config/serviceDashboard';
import type { DashboardMetric, DashboardSection, DashboardSectionId } from '../../config/serviceDashboard';
import { dashboardPath, dashboardRecord, dashboardRows, dashboardStats } from '../../utils/serviceDashboard';
import { formatCurrency } from '../../utils/currency';

const sectionIcons: Record<DashboardSectionId, LucideIcon> = { rental: CarFront, garage: Wrench, carwash: Droplets, appointments: CalendarDays, jobsheets: ClipboardList, inventory: Package, towing: Truck };
const shortcutIcons: Record<string, LucideIcon> = { pos: ShoppingCart, products: Package, purchasing: Layers3, accounting: BookOpen, attendance: Clock3, leave: Plane, payroll: Banknote, staff: Users };
const themeCopy: Record<string, { title: string; text: string; badge: string }> = {
  VEHICLE_RENTAL: { title: 'Your fleet. Your next journey.', text: 'Stay ahead of bookings, vehicle availability and the next handover.', badge: 'RENTAL OPERATIONS' },
  GARAGE: { title: 'Keep every service moving.', text: 'Follow estimates, workshop jobs and the customers waiting on your team.', badge: 'SERVICE CENTER OPERATIONS' },
  CAR_WASH: { title: 'A clear view of your wash day.', text: 'See the queue, work in progress and vehicles ready for collection.', badge: 'CAR WASH OPERATIONS' },
  GENERAL: { title: 'Your business, in motion.', text: 'Rental, service and wash operations, brought together around your work.', badge: 'OPERATIONS OVERVIEW' },
};

function MetricValue({ metric, value, loading }: { metric: DashboardMetric; value: unknown; loading: boolean }) {
  if (loading) return <span className="inline-block h-8 w-20 animate-pulse rounded-lg bg-slate-200/70" aria-label="Loading summary" />;
  const number = metricNumber(value);
  return <span>{number === null ? '—' : metric.money ? formatCurrency(number) : number.toLocaleString()}</span>;
}
function Notice({ text }: { text: string }) {
  return <p role="status" className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{text}</p>;
}
function QueueBars({ section, stats }: { section: DashboardSection; stats: Record<string, unknown> }) {
  const keys = section.id === 'carwash' ? ['waiting', 'inProgress', 'ready'] : section.id === 'jobsheets' ? ['pending', 'inProgress', 'completed'] : [];
  const entries = keys.map(key => ({ key, label: section.metrics.find(metric => metric.key === key)?.label ?? key, count: metricNumber(stats[key]) }));
  if (!entries.length || entries.some(entry => entry.count === null)) return null;
  const total = entries.reduce((sum, entry) => sum + Math.max(0, entry.count ?? 0), 0);
  return <div className="space-y-2 border-t border-slate-100 pt-4" aria-label={`${section.title} status distribution`}>
    {entries.map(({ key, label, count }, index) => <div key={key} className="flex items-center gap-3 text-[11px]"><span className="w-28 shrink-0 text-slate-500">{label}</span><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><span className={`block h-full rounded-full ${index === 2 ? 'bg-emerald-500' : index === 1 ? 'bg-blue-500' : 'bg-amber-400'}`} style={{ width: `${total ? Math.max(0, count ?? 0) / total * 100 : 0}%` }} /></span><span className="w-8 text-right font-semibold text-slate-700">{count}</span></div>)}
  </div>;
}
function RecentRows({ section, result, loading, href, timezone }: { section: DashboardSection; result?: DashboardResult; loading: boolean; href: string; timezone: string }) {
  if (!section.listEndpoint) return null;
  if (result?.error) return <Notice text="Recent activity could not be loaded. The summary above may still be available." />;
  const rows = dashboardRows(result?.data, section.listKey).filter(row => section.id !== 'appointments'
    || (!['CANCELLED', 'NO_SHOW', 'COMPLETED'].includes(String(row.status)) && new Date(String(row.scheduledAt)).getTime() >= Date.now())).slice(0, 4);
  return <div className="border-t border-slate-100 pt-4">
    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">{section.listTitle}</p>
    {loading ? <div className="h-14 animate-pulse rounded-xl bg-slate-50" aria-label="Loading recent activity" /> : rows.length ? <div className="divide-y divide-slate-100">{rows.map((row, index) => {
      const vehicle = dashboardRecord(row.vehicle);
      const customer = dashboardRecord(row.customer);
      const reference = String(row.bookingNumber ?? row.estimateNumber ?? row.jobNumber ?? row.appointmentNo ?? 'Record');
      const detail = [vehicle.registrationNo ?? row.vehiclePlate ?? row.vehicleReg ?? row.itemSummary, customer.name ?? row.customerName].filter(Boolean).map(String).join(' · ');
      const rawDate = row.scheduledAt ?? row.startAt;
      const date = rawDate ? new Date(String(rawDate)) : null;
      const when = date && Number.isFinite(date.getTime()) ? date.toLocaleString('en-GB', { timeZone: timezone, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
      const status = String(row.status ?? '').replace(/_/g, ' ');
      return <Link key={String(row.id ?? index)} to={href} className="flex min-w-0 items-center justify-between gap-3 rounded-lg py-2.5 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600"><div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-800">{reference}</p><p className="mt-0.5 truncate text-[11px] text-slate-500">{detail || when || 'Open record list'}{detail && when ? ` · ${when}` : ''}</p></div>{status && <span className={`shrink-0 rounded-md px-2 py-1 text-[8px] font-bold tracking-wide ${['READY', 'COMPLETED', 'APPROVED', 'CONFIRMED'].includes(String(row.status)) ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{status}</span>}</Link>;
    })}</div> : <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">{section.id === 'appointments' ? 'No appointments scheduled in the next 7 days.' : 'No recent records to show.'}</p>}
  </div>;
}
function OperationCard({ section, result, listResult, loading, base, branch, financial, timezone }: { section: DashboardSection; result?: DashboardResult; listResult?: DashboardResult; loading: boolean; base: string; branch: boolean; financial: boolean; timezone: string }) {
  const Icon = sectionIcons[section.id];
  const stats = dashboardStats(section.id, result?.data);
  const path = dashboardPath(section.id, section.path, branch);
  const href = `${base}/${path}`;
  const scope = section.branchScoped && branch ? 'Current branch' : 'Organization-wide';
  const listPath = section.id === 'rental' ? 'rental/bookings' : section.id === 'garage' ? 'garage' : section.id === 'carwash' ? 'carwash' : path;
  const utilization = section.id === 'rental' ? metricNumber(stats.utilizationPercent) : null;
  return <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm" data-testid={`dashboard-${section.id}`}>
    <div className="mb-5 flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="rounded-xl bg-blue-50 p-2.5 text-blue-600"><Icon className="h-5 w-5" aria-hidden="true" /></span><div className="min-w-0"><h3 className="text-sm font-bold text-slate-900">{section.title}</h3><p className="mt-0.5 text-[10px] text-slate-400">{scope}</p></div></div><Link to={href} aria-label={`Open ${section.title}`} className="rounded-lg border border-slate-100 p-2 text-slate-400 transition hover:border-blue-200 hover:text-blue-700"><ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></div>
    {result?.error ? <Notice text={result.error} /> : <>
      <div className="mb-4 grid grid-cols-2 gap-x-4 gap-y-5">{section.metrics.filter(metric => !metric.money).map(metric => <div key={metric.key}><p className="text-xl font-bold tabular-nums text-slate-900"><MetricValue metric={metric} value={stats[metric.key]} loading={loading} /></p><p className="mt-1 text-[11px] font-medium text-slate-600">{metric.label}</p><p className="mt-0.5 text-[10px] leading-4 text-slate-400">{metric.hint}</p></div>)}</div>
      {utilization !== null && <div className="mb-4 rounded-xl bg-blue-50/70 px-3 py-2.5"><div className="mb-1.5 flex items-center justify-between text-[10px] text-blue-800"><span>Fleet utilization</span><strong>{utilization}%</strong></div><div role="meter" aria-label="Fleet utilization" aria-valuenow={Math.max(0, Math.min(100, utilization))} aria-valuemin={0} aria-valuemax={100} className="h-1.5 overflow-hidden rounded-full bg-blue-100"><div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.max(0, Math.min(100, utilization))}%` }} /></div></div>}
      <QueueBars section={section} stats={stats} />
      {financial && section.metrics.some(metric => metric.money) && <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-3">{section.metrics.filter(metric => metric.money).map(metric => <div key={metric.key}><p className="text-[10px] text-slate-500">{metric.label}</p><p className="mt-1 text-base font-bold text-blue-900"><MetricValue metric={metric} value={stats[metric.key]} loading={loading} /></p><p className="mt-1 text-[9px] leading-4 text-slate-400">{metric.hint}</p></div>)}</div>}
    </>}
    <div className="mt-4"><RecentRows section={section} result={listResult} loading={loading} href={`${base}/${listPath}`} timezone={timezone} /></div>
    <Link to={href} className="mt-4 inline-flex items-center gap-2 text-[11px] font-semibold text-blue-700">Open {section.title.toLowerCase()} <ArrowRight className="h-3 w-3" aria-hidden="true" /></Link>
  </section>;
}

export default function ServiceDashboardPage() {
  const { branchCode } = useParams();
  const branch = Boolean(branchCode);
  const base = branch ? `/${branchCode}` : '/superadmin';
  const { industryType, regionalSettings } = useBusinessContext();
  const { hasPermission, hasAnyPermission, user } = usePermissions();
  const features = useOrgFeatures();
  const [requestTime, setRequestTime] = useState(() => new Date());
  const locationId = branch ? user?.locationId ?? user?.branchId ?? undefined : undefined;
  const sections = visibleDashboardSections(industryType, hasPermission).filter(section => !branch || !section.branchScoped || Boolean(locationId));
  const shortcuts = visibleDashboardShortcuts(hasPermission, branch, features);
  const sectionKey = sections.map(section => section.id).join(',');
  const resources = useMemo(() => dashboardResources(sections, locationId, requestTime), [sectionKey, locationId, requestTime]); // eslint-disable-line react-hooks/exhaustive-deps
  const scope = JSON.stringify([user?.id, user?.businessId, branchCode, locationId, industryType, user?.role?.permissions.map(permission => permission.name).sort(), sectionKey]);
  const dashboard = useServiceDashboardData(user ? resources : [], scope);
  const copy = themeCopy[industryType] ?? themeCopy.GENERAL;
  const primaryId = ({ VEHICLE_RENTAL: 'rental', GARAGE: 'garage', CAR_WASH: 'carwash' } as Record<string, string>)[industryType];
  const primary = sections.find(section => section.id === primaryId);
  const overview = primary ? primary.metrics.filter(metric => !metric.money).slice(0, 4).map(metric => ({ section: primary, metric })) : sections.slice(0, 4).map(section => ({ section, metric: section.metrics[0] }));
  const financial = hasAnyPermission(['accounting.read', 'reports.view', 'sales.read']);
  const updated = dashboard.updatedAt?.toLocaleTimeString('en-GB', { timeZone: regionalSettings.timezone, hour: '2-digit', minute: '2-digit' });
  const today = new Date().toLocaleDateString('en-GB', { timeZone: regionalSettings.timezone, weekday: 'long', day: 'numeric', month: 'long' });
  const attention = sections.flatMap(section => {
    const result = dashboard.results[section.id];
    if (!result?.data || result.error) return [];
    const stats = dashboardStats(section.id, result.data);
    const rules: Record<string, { key: string; text: string; path: string }[]> = {
      rental: [{ key: 'maintenance', text: 'vehicles in maintenance', path: 'rental/maintenance' }],
      garage: [{ key: 'dueReminders', text: 'service reminders due', path: 'garage/reminders' }],
      carwash: [{ key: 'ready', text: 'vehicles ready to collect', path: 'carwash' }, { key: 'waiting', text: 'vehicles waiting for a wash', path: 'carwash' }],
      appointments: [{ key: 'pendingRequests', text: 'appointment requests to review', path: 'appointments' }],
      inventory: [{ key: 'lowStockItems', text: 'stock lines running low', path: 'stock/dashboard?status=low_stock' }, { key: 'outOfStockItems', text: 'stock lines out of stock', path: 'stock/dashboard?status=out_of_stock' }],
    };
    const alerts = (rules[section.id] ?? []).flatMap(rule => { const count = metricNumber(stats[rule.key]); return count !== null && count > 0 ? [{ id: section.id + rule.key, label: `${count.toLocaleString()} ${rule.text}`, path: rule.path }] : []; });
    if (section.id === 'rental' && Array.isArray(stats.expiringDocuments) && stats.expiringDocuments.length) alerts.push({ id: 'rental-documents', label: `${stats.expiringDocuments.length} vehicles with documents expiring soon`, path: 'rental/fleet' });
    return alerts;
  });
  const errors = Object.values(dashboard.results).filter(result => result.error).length;
  return <div className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-7" data-testid="service-dashboard">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-blue-600">{user?.business?.name || 'SellMate Operations'}</p><h1 className="mt-1 text-xl font-extrabold text-slate-900">{branch ? 'Branch workspace' : 'Business overview'}</h1><p className="mt-1 text-xs text-slate-400">{today}{branch ? ` · ${branchCode}` : ''}</p></div><button type="button" onClick={() => { setRequestTime(new Date()); dashboard.refresh(); }} disabled={dashboard.loading || !resources.length} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-300 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${dashboard.loading && resources.length ? 'animate-spin' : ''}`} aria-hidden="true" />Refresh</button></div>
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-950 via-blue-900 to-blue-700 p-6 text-white sm:p-7"><div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border-[40px] border-white/5" aria-hidden="true" /><p className="text-[9px] font-bold tracking-[.2em] text-blue-200">{copy.badge}</p><h2 className="relative mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{copy.title}</h2><p className="relative mt-2 max-w-xl text-xs leading-6 text-blue-100/80">{copy.text}</p><div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] text-blue-100"><span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />Your permitted workspace</span><span className="flex items-center gap-1.5"><Activity className="h-3.5 w-3.5" aria-hidden="true" />{dashboard.loading && resources.length ? 'Updating summaries…' : updated ? `Updated ${updated}` : 'Ready when you are'}</span></div></section>
    {!!overview.length && <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{overview.map(({ section, metric }) => {
      const Icon = sectionIcons[section.id];
      const result = dashboard.results[section.id];
      const stats = dashboardStats(section.id, result?.data);
      return <Link key={section.id + metric.key} to={`${base}/${dashboardPath(section.id, section.path, branch)}`} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-blue-300"><div className="mb-3 flex items-center justify-between"><span className="text-[10px] font-medium text-slate-500">{metric.label}</span><Icon className="h-4 w-4 text-blue-500" aria-hidden="true" /></div><p className="text-2xl font-extrabold tabular-nums text-slate-900"><MetricValue metric={metric} value={result?.error ? undefined : stats[metric.key]} loading={dashboard.loading} /></p><p className="mt-2 text-[9px] leading-4 text-slate-400">{result?.error ? 'Summary unavailable' : metric.hint}</p></Link>;
    })}</div>}
    {!!errors && <Notice text={`${errors} dashboard ${errors === 1 ? 'request is' : 'requests are'} unavailable. Other sections remain available; refresh to retry.`} />}
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_290px]">
      <div className="min-w-0"><div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-bold text-slate-900">Operations at a glance</h2><span className="text-[10px] text-slate-400">{sections.length} permitted {sections.length === 1 ? 'module' : 'modules'}</span></div>
        {sections.length ? <div className={`grid items-start gap-4 ${sections.length > 1 ? 'lg:grid-cols-2' : ''}`}>{sections.map(section => <OperationCard key={section.id} section={section} result={dashboard.results[section.id]} listResult={dashboard.results[section.id + '-list']} loading={dashboard.loading} base={base} branch={branch} financial={financial} timezone={regionalSettings.timezone} />)}</div> : <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center"><ShieldCheck className="mx-auto mb-3 h-9 w-9 text-blue-300" aria-hidden="true" /><h3 className="text-sm font-bold text-slate-800">Your workspace is ready</h3><p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-slate-500">No operations summaries are assigned to your role yet. Your administrator can grant module read permissions. Any tools you can use are shown alongside.</p></div>}
      </div>
      <aside className="space-y-4">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center gap-2"><AlertCircle className="h-4 w-4 text-amber-500" aria-hidden="true" /><h2 className="text-sm font-bold text-slate-900">Needs attention</h2></div>{dashboard.loading ? <p className="text-xs text-slate-400">Checking your permitted operations…</p> : attention.length ? <div className="space-y-2">{attention.slice(0, 7).map(alert => <Link key={alert.id} to={`${base}/${alert.path}`} className="flex items-start justify-between gap-2 rounded-xl border border-amber-100 bg-amber-50/60 p-3 text-[11px] font-medium leading-5 text-amber-900">{alert.label}<ArrowRight className="mt-1 h-3 w-3 shrink-0" aria-hidden="true" /></Link>)}</div> : <div className="flex items-start gap-2 text-xs leading-6 text-slate-500"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />{errors ? 'Some summaries are unavailable. Refresh before reviewing alerts.' : sections.length ? 'No attention flags in the available summaries.' : 'Alerts appear when your role has access to an operations summary.'}</div>}</section>
        {!!shortcuts.length && <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><h2 className="mb-3 text-sm font-bold text-slate-900">Your business tools</h2><div className="divide-y divide-slate-100">{shortcuts.map(shortcut => { const Icon = shortcutIcons[shortcut.id] ?? Gauge; return <Link key={shortcut.id} to={`${base}/${dashboardPath(shortcut.id, shortcut.path, branch)}`} className="group flex items-center gap-3 py-3"><span className="rounded-lg bg-slate-50 p-2 text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600"><Icon className="h-4 w-4" aria-hidden="true" /></span><div className="min-w-0 flex-1"><h3 className="text-[11px] font-semibold text-slate-700">{shortcut.label}</h3><p className="mt-0.5 text-[9px] leading-4 text-slate-400">{shortcut.description}</p></div><ArrowRight className="h-3 w-3 text-slate-300 group-hover:text-blue-500" aria-hidden="true" /></Link>; })}</div></section>}
        <p className="px-1 text-[10px] leading-5 text-slate-400">Vertical summaries and recent lists are organization-wide. Job sheets and inventory use the current branch when applicable. Operational receipts and estimate values are shown separately; they are not ledger profit.</p>
      </aside>
    </div>
  </div>;
}
