import { ShoppingCart, Zap, Wallet, BarChart3, ClipboardList, CreditCard, Undo2, Tags, Gift, Settings2, Package, QrCode, FolderTree, BookOpen, FileText, Receipt, Clock, ShieldCheck, ArrowLeftRight } from 'lucide-react';
import { PERMISSIONS } from '../store/types';

// Counter sales, purchasing and stock support rental businesses as well as workshops.
export const BUSINESS_LINKS = [
  { id: 'pos', label: 'POS', branch: 'pos', icon: ShoppingCart, permission: PERMISSIONS.SALES_CREATE, section: 'sales' },
  { id: 'quick-pos', label: 'Quick POS', admin: 'quick-pos', branch: 'quick-pos', icon: Zap, permission: PERMISSIONS.SALES_CREATE, section: 'sales' },
  { id: 'cash-drawer', label: 'Cash Drawer', admin: 'cash-drawer', branch: 'cash-drawer', icon: Wallet, permission: PERMISSIONS.SALES_READ, section: 'sales' },
  { id: 'sales', label: 'Sales', admin: 'sales/monitor', branch: 'sales', icon: BarChart3, module: 'sales', section: 'sales' },
  { id: 'orders', label: 'Orders', admin: 'orders/monitor', branch: 'orders', icon: ClipboardList, module: 'sales', section: 'sales' },
  { id: 'pending-orders', label: 'Pending Orders', admin: 'pending-orders', branch: 'pending-orders', icon: Clock, module: 'sales', section: 'sales' },
  { id: 'pending-cancel-approvals', label: 'Cancel Approvals', admin: 'pending-cancel-approvals', branch: 'pending-cancel-approvals', icon: ClipboardList, module: 'sales', section: 'sales' },
  { id: 'pre-order-pos', label: 'Pre-order POS', admin: 'pre-order-pos', branch: 'pre-order-pos', icon: ShoppingCart, permission: PERMISSIONS.SALES_CREATE, section: 'sales' },
  { id: 'advance-payments', label: 'Advance Payments', admin: 'advance-payments', branch: 'advance-payments', icon: CreditCard, module: 'sales', section: 'sales' },
  { id: 'returns', label: 'Returns & Exchanges', admin: 'returns', branch: 'returns', icon: Undo2, module: 'productreturns', section: 'sales' },
  { id: 'installments', label: 'Installment Plans', admin: 'installments', branch: 'installments', icon: CreditCard, module: 'installments', section: 'sales' },
  { id: 'sale-jobs', label: 'Sale Jobs', admin: 'sale-jobs/monitor', branch: 'sale-jobs', icon: ClipboardList, module: 'salejobs', section: 'sales' },
  { id: 'purchase-orders', label: 'Purchase Orders', admin: 'purchase-orders', branch: 'purchase-orders', icon: ClipboardList, permissions: [PERMISSIONS.PURCHASEORDERS_READ, PERMISSIONS.PURCHASEORDERS_CREATE, PERMISSIONS.SUPPLIERS_READ], section: 'inventory' },
  { id: 'goods-receipts', label: 'Goods Receipts', branch: 'goods-receipts', icon: Package, module: 'goodsreceipts', section: 'inventory' },
  { id: 'transfers', label: 'Stock Transfers', branch: 'transfers', icon: ArrowLeftRight, module: 'stock-transfers', section: 'inventory' },
  { id: 'warranty', label: 'Warranty & Claims', admin: 'warranty/management', branch: 'warranty', icon: ShieldCheck, module: 'warranty', section: 'sales' },
  { id: 'stock-dashboard', label: 'Stock Dashboard', admin: 'stock/dashboard', branch: 'stock/dashboard', icon: Package, permission: PERMISSIONS.INVENTORY_READ, section: 'inventory' },
  { id: 'categories', label: 'Product Categories', admin: 'categories/management', icon: FolderTree, module: 'productcategories', section: 'inventory' },
  { id: 'barcodes', label: 'Barcodes & Labels', admin: 'stock/barcodes', branch: 'barcodes', icon: QrCode, module: 'products', section: 'inventory' },
  { id: 'product-usage', label: 'Stock Usage', admin: 'product-usage', branch: 'product-usage', icon: BookOpen, module: 'inventory', section: 'inventory' },
  { id: 'serials', label: 'Serial Numbers', admin: 'serials', branch: 'serials', icon: Tags, module: 'inventory', section: 'inventory' },
  { id: 'addon-requests', label: 'Stock Requests', admin: 'addon-requests', branch: 'addon-requests', icon: Package, permission: PERMISSIONS.PRODUCTS_READ, section: 'inventory' },
  { id: 'creditors', label: 'Supplier Balances / AP', admin: 'suppliers/creditors', branch: 'suppliers/creditors', icon: FileText, permissions: [PERMISSIONS.SUPPLIERS_READ, PERMISSIONS.PURCHASEORDERS_READ], section: 'finance' },
  { id: 'debtors', label: 'Customer Balances / AR', admin: 'debtors', branch: 'debtors', icon: FileText, module: 'sales', section: 'finance' },
  { id: 'expenses', label: 'Expenses', admin: 'expenses', branch: 'expenses', icon: Receipt, permission: PERMISSIONS.SALES_READ, section: 'finance' },
  { id: 'reports', label: 'Reports', admin: 'reports', icon: BarChart3, permissions: [PERMISSIONS.REPORTS_VIEW, PERMISSIONS.REPORTS_EXPORT], section: 'finance' },
  { id: 'discounts', label: 'Discounts', admin: 'discounts', icon: Tags, module: 'products', section: 'admin' },
  { id: 'free-offers', label: 'Free Offers', admin: 'free-offers', icon: Gift, module: 'products', section: 'admin' },
  { id: 'pos-settings', label: 'POS Settings', admin: 'pos/settings', icon: Settings2, permission: PERMISSIONS.SALES_CREATE, section: 'admin' },
] satisfies { id: string; label: string; admin?: string; branch?: string; icon: typeof ShoppingCart; module?: string; permission?: string; permissions?: string[]; section: string }[];

export const adminBusinessMenu = BUSINESS_LINKS.flatMap(item => 'admin' in item ? [{ id: item.id, label: item.label, path: `/superadmin/${item.admin}`, icon: item.icon, section: item.section }] : []);
export const branchBusinessMenu = (code: string) => BUSINESS_LINKS.flatMap(item => 'branch' in item ? [{ id: item.id, name: item.label, path: `/${code}/${item.branch}`, icon: item.icon, section: item.section }] : []);
export const businessMenuPermissions = BUSINESS_LINKS.map(item => ({
  id: item.id,
  ...('module' in item ? { requiredModule: item.module } : {}),
  ...('permission' in item ? { requiredPermission: item.permission } : {}),
  ...('permissions' in item ? { requiredPermissions: item.permissions, requireAnyPermission: true } : {}),
}));
