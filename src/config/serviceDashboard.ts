import type { IndustryType } from '../context/BusinessContext';
import { industryAllowsFeature } from '../utils/industryFeatures';
import type { IndustryFeature } from '../utils/industryFeatures';
import { LEAVE_MANAGEMENT_PERMISSIONS } from '../store/types';

export type DashboardSectionId = 'rental' | 'garage' | 'carwash' | 'appointments' | 'jobsheets' | 'inventory' | 'towing';
export interface DashboardMetric { key: string; label: string; hint: string; money?: boolean }
export interface DashboardSection {
  id: DashboardSectionId;
  title: string;
  description: string;
  permission: string;
  feature?: IndustryFeature;
  path: string;
  endpoint: string;
  listEndpoint?: string;
  listKey?: string;
  listTitle?: string;
  branchScoped?: boolean;
  metrics: DashboardMetric[];
}
export const DASHBOARD_SECTIONS: DashboardSection[] = [
  { id: 'rental', title: 'Rental & Fleet', description: 'Bookings, availability and equipment on hire', permission: 'rental.read', feature: 'rental', path: 'rental', endpoint: '/rental/stats', listEndpoint: '/rental/bookings?limit=5', listKey: 'bookings', listTitle: 'Latest bookings', metrics: [
    { key: 'activeBookings', label: 'Active bookings', hint: 'Confirmed or checked out' },
    { key: 'available', label: 'Vehicles available', hint: 'Ready for the next booking' },
    { key: 'rented', label: 'Vehicles on hire', hint: 'Currently rented' },
    { key: 'maintenance', label: 'In maintenance', hint: 'Fleet requiring service' },
    { key: 'equipmentOut', label: 'Equipment on hire', hint: 'Individually tracked units' },
    { key: 'monthCollected', label: 'Rent collected this month', hint: 'Rent receipts less refunds; excludes deposits', money: true },
  ] },
  { id: 'garage', title: 'Garage & Service Center', description: 'Estimates, approvals and scheduled service', permission: 'garage.read', feature: 'garage', path: 'garage', endpoint: '/garage/stats', listEndpoint: '/garage/estimates?limit=5', listKey: 'estimates', listTitle: 'Latest estimates', metrics: [
    { key: 'pendingEstimates', label: 'Estimates awaiting approval', hint: 'Draft and sent estimates' },
    { key: 'approvedEstimates', label: 'Approved estimates', hint: 'Ready for workshop follow-up' },
    { key: 'dueReminders', label: 'Service reminders due', hint: 'Pending reminders due today or earlier' },
    { key: 'totalVehicles', label: 'Customer vehicles', hint: 'Active registered vehicles' },
    { key: 'monthApprovedValue', label: 'Approved value this month', hint: 'Approved / converted estimates; not collected cash', money: true },
  ] },
  { id: 'carwash', title: 'Car Wash & Detailing', description: 'Keep the queue moving from arrival to collection', permission: 'carwash.read', feature: 'carwash', path: 'carwash', endpoint: '/carwash/stats', listEndpoint: '/carwash/jobs?limit=5', listKey: 'jobs', listTitle: 'Latest wash jobs', metrics: [
    { key: 'waiting', label: 'Waiting', hint: 'Vehicles waiting for a bay' },
    { key: 'inProgress', label: 'In progress', hint: 'In a bay or drying' },
    { key: 'ready', label: 'Ready to collect', hint: 'Finished and awaiting collection' },
    { key: 'todayJobs', label: "Today's arrivals", hint: 'Jobs created today' },
    { key: 'activeMemberships', label: 'Active memberships', hint: 'Current wash memberships' },
    { key: 'todayRevenue', label: "Today's wash receipts", hint: 'Payments on non-cancelled jobs created today', money: true },
  ] },
  { id: 'appointments', title: 'Appointments', description: 'Bookings and customer visits', permission: 'appointment.read', feature: 'appointment', path: 'appointments', endpoint: '/appointments/stats', listEndpoint: '/appointments', listTitle: 'Upcoming appointments · next 7 days', metrics: [
    { key: 'today', label: "Today's appointments", hint: 'Scheduled for today' },
    { key: 'pendingRequests', label: 'Booking requests', hint: 'Awaiting scheduling' },
    { key: 'upcoming', label: 'Upcoming', hint: 'Scheduled and confirmed appointments' },
  ] },
  { id: 'jobsheets', title: 'Service Job Sheets', description: 'Workshop work and customer handovers', permission: 'jobsheets.read', path: 'jobsheets', endpoint: '/jobsheets/stats', branchScoped: true, metrics: [
    { key: 'pending', label: 'Pending jobs', hint: 'Work waiting to start' },
    { key: 'inProgress', label: 'Work in progress', hint: 'Jobs currently being worked on' },
    { key: 'completed', label: 'Completed jobs', hint: 'Completed job sheets' },
    { key: 'totalJobSheets', label: 'Total jobs', hint: 'All recorded job sheets' },
  ] },
  { id: 'inventory', title: 'Stock & Consumables', description: 'Parts, supplies and replenishment', permission: 'inventory.read', path: 'stock/dashboard', endpoint: '/inventory/dashboard-stats', branchScoped: true, metrics: [
    { key: 'lowStockItems', label: 'Low-stock lines', hint: 'Positive stock at or below minimum' },
    { key: 'outOfStockItems', label: 'Out-of-stock lines', hint: 'Inventory rows with zero quantity' },
    { key: 'totalItems', label: 'Stock lines', hint: 'Product / location inventory rows' },
  ] },
  { id: 'towing', title: 'Towing & Roadside', description: 'Recovery requests and dispatch', permission: 'towing.read', feature: 'towing', path: 'towing', endpoint: '/towing/stats', metrics: [
    { key: 'active', label: 'Active recoveries', hint: 'Requested through picked-up jobs' },
    { key: 'completedToday', label: 'Completed today', hint: 'Recoveries completed today' },
  ] },
];

export function visibleDashboardSections(industry: IndustryType, hasPermission: (permission: string) => boolean) {
  return DASHBOARD_SECTIONS.filter(section => hasPermission(section.permission)
    && (!section.feature || industryAllowsFeature(industry, section.feature))
    && (section.id !== 'jobsheets' || ['GENERAL', 'GARAGE', 'ELECTRONICS'].includes(industry)));
}

export interface DashboardShortcut {
  id: string; label: string; description: string; path: string; permissions: string[];
  adminOnly?: boolean; staffFeature?: boolean; supplierFeature?: boolean;
}
export const DASHBOARD_SHORTCUTS: DashboardShortcut[] = [
  { id: 'pos', label: 'POS & billing', description: 'Counter sales and payments', path: 'quick-pos', permissions: ['sales.create'] },
  { id: 'products', label: 'Products & stock', description: 'Your catalog and stock records', path: 'products', permissions: ['products.read'] },
  { id: 'purchasing', label: 'Suppliers & purchasing', description: 'Orders, receipts and suppliers', path: 'purchase-orders', permissions: ['purchaseorders.read', 'purchaseorders.create', 'suppliers.read'], supplierFeature: true },
  { id: 'accounting', label: 'Accounting', description: 'Ledger and financial reports', path: 'accounting', permissions: ['accounting.read'] },
  { id: 'attendance', label: 'Attendance', description: 'Working hours and attendance', path: 'attendance', permissions: ['attendance.read'] },
  { id: 'leave', label: 'Leave', description: 'Requests, balances and time off', path: 'leave', permissions: ['leave.view_own', 'leave.create_own', 'leave.view', ...LEAVE_MANAGEMENT_PERMISSIONS] },
  { id: 'payroll', label: 'Payroll', description: 'Salary runs and payslips', path: 'payroll', permissions: ['payroll.read'], adminOnly: true, staffFeature: true },
  { id: 'staff', label: 'Staff & technicians', description: 'Your people and assignments', path: 'staff/management', permissions: ['users.read'], adminOnly: true, staffFeature: true },
];
export function visibleDashboardShortcuts(hasPermission: (permission: string) => boolean, branch: boolean, flags: { staffManagementEnabled: boolean; supplierOrdersEnabled: boolean; loading?: boolean }) {
  return DASHBOARD_SHORTCUTS.filter(item => (!item.adminOnly || !branch)
    && (!item.staffFeature || (!flags.loading && flags.staffManagementEnabled))
    && (!item.supplierFeature || (!flags.loading && flags.supplierOrdersEnabled))
    && (item.id !== 'leave' || branch || LEAVE_MANAGEMENT_PERMISSIONS.some(hasPermission))
    && item.permissions.some(hasPermission));
}

export interface DashboardResource { id: string; sectionId: DashboardSectionId; endpoint: string }
export function dashboardResources(sections: DashboardSection[], locationId?: string, now = new Date()): DashboardResource[] {
  return sections.flatMap(section => {
    const scoped = section.branchScoped && locationId ? `?locationId=${encodeURIComponent(locationId)}` : '';
    const resources: DashboardResource[] = [{ id: section.id, sectionId: section.id, endpoint: section.endpoint + scoped }];
    if (section.listEndpoint) {
      const endpoint = section.id === 'appointments'
        ? `/appointments?from=${encodeURIComponent(now.toISOString())}&to=${encodeURIComponent(new Date(now.getTime() + 7 * 86400000).toISOString())}`
        : section.listEndpoint;
      resources.push({ id: section.id + '-list', sectionId: section.id, endpoint });
    }
    return resources;
  });
}

export function metricNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}
