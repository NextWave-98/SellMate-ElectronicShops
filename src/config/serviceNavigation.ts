import { adminBusinessMenu } from './businessNavigation';
import { Car, Wrench, Droplets, CalendarDays, Truck, Users, Clock, Plane, Banknote, BookOpen, ClipboardList, Package, FileText, Building2, Shield, Bell, Settings2, LayoutDashboard, BaggageClaim, ArrowLeftRight, ListChecks, GraduationCap, CreditCard, Key, MessageSquare, Globe } from 'lucide-react';
import type { IndustryFeature } from '../utils/industryFeatures';

export const SERVICE_LINKS = [
  { id: 'rental', label: 'Vehicle & Equipment Rental', path: 'rental', icon: Car, feature: 'rental', module: 'rental', description: 'Fleet, equipment, bookings, agreements and maintenance' },
  { id: 'garage', label: 'Garage & Service Center', path: 'garage', icon: Wrench, feature: 'garage', module: 'garage', description: 'Customer vehicles, estimates and service reminders' },
  { id: 'carwash', label: 'Car Wash & Detailing', path: 'carwash', icon: Droplets, feature: 'carwash', module: 'carwash', description: 'Service queue, packages and memberships' },
  { id: 'appointments', label: 'Appointments', path: 'appointments', icon: CalendarDays, feature: 'appointment', module: 'appointment', description: 'Bookings, availability and customer reminders' },
  { id: 'towing', label: 'Towing & Roadside', path: 'towing', icon: Truck, feature: 'towing', module: 'towing', description: 'Dispatch, recovery and roadside assistance' },
] satisfies { id: string; label: string; path: string; icon: typeof Car; feature: IndustryFeature; module: string; description: string }[];

export const adminServiceMenu = [
  { id: 'dashboard', label: 'Dashboard', path: '/superadmin/dashboard', icon: LayoutDashboard },
  ...SERVICE_LINKS.map(item => ({ ...item, path: `/superadmin/${item.path}`, section: 'operations' })),
  { id: 'jobsheets', label: 'Service Job Sheets', path: '/superadmin/job-sheets/monitor', icon: ClipboardList, section: 'operations' },
  { id: 'crm-tasks', label: 'Customer Follow-ups', path: '/superadmin/crm-tasks', icon: ListChecks, section: 'operations' },
  { id: 'shops', label: 'Branches', path: '/superadmin/shops/management', icon: Building2, section: 'people' },
  { id: 'customer', label: 'Customers', path: '/superadmin/customers/management', icon: Users, section: 'people' },
  { id: 'staff', label: 'Staff', path: '/superadmin/staff/management', icon: Users, section: 'people' },
  { id: 'staff-skills', label: 'Technician Skills', path: '/superadmin/staff-skills', icon: GraduationCap, section: 'people' },
  { id: 'attendance', label: 'Attendance', path: '/superadmin/attendance', icon: Clock, section: 'people' },
  { id: 'leave', label: 'Leave', path: '/superadmin/leave', icon: Plane, section: 'people' },
  { id: 'payroll', label: 'Payroll', path: '/superadmin/payroll', icon: Banknote, section: 'people' },
  { id: 'roles', label: 'Roles & Permissions', path: '/superadmin/roles/management', icon: Shield, section: 'people' },
  { id: 'parts', label: 'Parts & Consumables', path: '/superadmin/parts/management', icon: Wrench, section: 'inventory' },
  { id: 'stock', label: 'Stock', path: '/superadmin/stock/management', icon: Package, section: 'inventory' },
  { id: 'inventory', label: 'Inventory', path: '/superadmin/inventory/monitor', icon: Package, section: 'inventory' },
  { id: 'suppliers', label: 'Suppliers', path: '/superadmin/suppliers/management', icon: BaggageClaim, section: 'inventory' },
  { id: 'goods-receipts', label: 'Goods Receipts', path: '/superadmin/goods-receipts', icon: FileText, section: 'inventory' },
  { id: 'transfers', label: 'Stock Transfers', path: '/superadmin/transfers', icon: ArrowLeftRight, section: 'inventory' },
  { id: 'accounting', label: 'Accounting', path: '/superadmin/accounting', icon: BookOpen, section: 'finance' },
  { id: 'payments', label: 'Payments', path: '/superadmin/payments/management', icon: CreditCard, section: 'finance' },
  { id: 'invoices', label: 'Invoices', path: '/superadmin/invoices', icon: FileText, section: 'finance' },
  { id: 'notifications', label: 'Notifications', path: '/superadmin/notifications/dashboard', icon: Bell, section: 'admin' },
  { id: 'communication-settings', label: 'Channel Credentials', path: '/superadmin/communication/settings', icon: Key, section: 'admin' },
  { id: 'whatsapp-settings', label: 'WhatsApp Settings', path: '/superadmin/communication/whatsapp', icon: MessageSquare, section: 'admin' },
  { id: 'whatsapp-inbox', label: 'WhatsApp Inbox', path: '/superadmin/communication/whatsapp/inbox', icon: MessageSquare, section: 'admin' },
  { id: 'website', label: 'Website & CMS', path: '/superadmin/website', icon: Globe, section: 'admin' },
  ...adminBusinessMenu,
  { id: 'profile', label: 'Business Settings', path: '/superadmin/profile', icon: Settings2, section: 'admin' },
];
