import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock, Plane, Users, Banknote, ShoppingCart, Package, ClipboardList } from 'lucide-react';
import { SERVICE_LINKS } from '../../config/serviceNavigation';
import { useBusinessContext } from '../../context/BusinessContext';
import { usePermissions } from '../../hooks/usePermissions';
import { LEAVE_MANAGEMENT_PERMISSIONS, PERMISSIONS } from '../../store/types';
import { industryAllowsFeature } from '../../utils/industryFeatures';

export default function ServiceDashboardPage() {
  const { branchCode } = useParams();
  const base = branchCode ? `/${branchCode}` : '/superadmin';
  const { industryType } = useBusinessContext();
  const { canAccessModule, hasAnyPermission, hasPermission } = usePermissions();
  const operations = SERVICE_LINKS.filter(item => industryAllowsFeature(industryType, item.feature) && canAccessModule(item.module));
  const support = [
    { label: 'POS & Billing', path: 'quick-pos', module: 'sales', icon: ShoppingCart, description: 'Counter sales, quotations, receipts and payments' },
    { label: 'Products & Inventory', path: branchCode ? 'products' : 'stock/management', module: 'products', icon: Package, description: 'Parts, consumables, stock levels and item management' },
    { label: 'Suppliers & Purchasing', path: 'purchase-orders', module: 'purchaseorders', icon: ClipboardList, description: 'Suppliers, purchase orders, receipts and outstanding balances' },
    { label: 'Accounting', path: 'accounting', module: 'accounting', icon: BookOpen, description: 'Accounts, journals, payments and financial reports' },
    { label: 'Attendance', path: 'attendance', module: 'attendance', icon: Clock, description: 'Working hours and attendance records' },
    { label: branchCode ? 'My Leave' : 'Leave Management', path: 'leave', module: 'leave', icon: Plane, description: 'Requests, balances, holidays and leave policies' },
    ...(!branchCode ? [
      { label: 'Payroll', path: 'payroll', module: 'payroll', icon: Banknote, description: 'Salary runs, deductions and payslips' },
      { label: 'Staff', path: 'staff/management', module: 'users', icon: Users, description: 'Employees, technicians and branch assignments' },
    ] : []),
  ].filter(item => item.path === 'quick-pos' ? hasPermission(PERMISSIONS.SALES_CREATE)
    : item.path === 'purchase-orders' ? hasAnyPermission([PERMISSIONS.PURCHASEORDERS_READ, PERMISSIONS.PURCHASEORDERS_CREATE, PERMISSIONS.SUPPLIERS_READ])
    : item.module === 'leave' && !branchCode
    ? hasAnyPermission(LEAVE_MANAGEMENT_PERMISSIONS)
    : canAccessModule(item.module));

  return <div className="mx-auto max-w-7xl space-y-8 p-4 sm:p-6 lg:p-8">
    <section className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-950 via-blue-900 to-blue-700 p-6 text-white sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-blue-200">SellMate Operations</p>
      <h1 className="mt-3 text-2xl font-bold sm:text-3xl">Your rental & service workspace</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100">Manage bookings, vehicles and service work, with your people and finances in one place.</p>
    </section>
    <section aria-labelledby="operations-title">
      <h2 id="operations-title" className="mb-4 text-lg font-bold">Operations</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {operations.map(({ id, label, path, icon: Icon, description }) => <Link key={id} to={`${base}/${path}`} className="group rounded-xl border border-blue-100 bg-card p-5 transition hover:border-blue-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-blue-600">
          <div className="mb-5 flex items-center justify-between"><span className="rounded-lg bg-blue-50 p-3 text-blue-700"><Icon className="h-6 w-6" /></span><ArrowRight className="h-4 w-4 text-blue-500 transition group-hover:translate-x-1" /></div>
          <h3 className="font-bold">{label}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
        </Link>)}
      </div>
      {!operations.length && <p className="rounded-xl border p-5 text-sm text-muted-foreground">No operations modules are assigned to your role. Your administrator can update your access.</p>}
    </section>
    {support.length > 0 && <section aria-labelledby="support-title"><h2 id="support-title" className="mb-4 text-lg font-bold">Business Tools, People & Finance</h2><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{support.map(({ label, path, icon: Icon, description }) => <Link key={path} to={`${base}/${path}`} className="flex gap-4 rounded-xl border bg-card p-5 transition hover:border-blue-300 hover:bg-blue-50/50"><Icon className="mt-1 h-5 w-5 shrink-0 text-blue-600" /><div><h3 className="text-sm font-bold">{label}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p></div></Link>)}</div></section>}
  </div>;
}
