import { branchBusinessMenu } from './businessNavigation';
import { LayoutDashboard, ClipboardList, Wrench, Package, Users, Clock, Plane, BookOpen, BaggageClaim, ListChecks, Settings2 } from 'lucide-react';
import { SERVICE_LINKS } from './serviceNavigation';

export function branchServiceMenu(branchCode: string) {
  const base = `/${branchCode}`;
  return [
    { id: 'dashboard', name: 'Dashboard', path: `${base}/dashboard`, icon: LayoutDashboard },
    ...SERVICE_LINKS.map(item => ({ id: item.id, name: item.label, path: `${base}/${item.path}`, icon: item.icon })),
    { id: 'jobsheets', name: 'Service Job Sheets', path: `${base}/jobsheets`, icon: ClipboardList },
    { id: 'parts', name: 'Parts & Consumables', path: `${base}/parts`, icon: Wrench },
    { id: 'products', name: 'Products & Stock', path: `${base}/products`, icon: Package },
    { id: 'suppliers', name: 'Supplier Orders', path: `${base}/suppliers/management`, icon: BaggageClaim },
    { id: 'customers', name: 'Customers', path: `${base}/customers`, icon: Users },
    { id: 'attendance', name: 'My Attendance', path: `${base}/attendance`, icon: Clock },
    { id: 'leave', name: 'My Leave', path: `${base}/leave`, icon: Plane },
    { id: 'leave-manage', name: 'Team Leave', path: `${base}/team-leave`, icon: Plane },
    { id: 'accounting', name: 'Accounting', path: `${base}/accounting`, icon: BookOpen },
    { id: 'crm-tasks', name: 'Customer Follow-ups', path: `${base}/crm-tasks`, icon: ListChecks },
    ...branchBusinessMenu(branchCode),
    { id: 'profile', name: 'My Profile', path: `${base}/profile`, icon: Settings2 },
  ];
}
