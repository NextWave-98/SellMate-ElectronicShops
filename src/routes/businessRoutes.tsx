import { lazy } from 'react';
import { Route } from 'react-router-dom';
import { PermissionRoute } from './PermissionRoute';
import { PERMISSIONS } from '../store/types';

const SuppliersPage = lazy(() => import('../pages/organizationadmin/SuppliersPage'));
const CreditorsPage = lazy(() => import('../pages/organizationadmin/CreditorsPage'));
const DebtorsPage = lazy(() => import('../pages/organizationadmin/DebtorsPage'));
const ExpensesPage = lazy(() => import('../pages/branch/ExpensesPage'));
const PendingOrdersPage = lazy(() => import('../pages/branch/PendingOrdersPage'));
const PreOrderPOSPage = lazy(() => import('../pages/branch/PreOrderPOSPage'));
const GoodsReceiptsPage = lazy(() => import('../pages/organizationadmin/GoodsReceiptsPage'));
const StockTransfersPage = lazy(() => import('../pages/organizationadmin/StockTransfersPage'));
const PendingCancelApprovalsPage = lazy(() => import('../pages/branch/PendingCancelApprovalsPage'));

export function businessRoutes(branch = false) {
  return <>
    <Route path="purchase-orders" element={<PermissionRoute permissions={[PERMISSIONS.PURCHASEORDERS_READ, PERMISSIONS.PURCHASEORDERS_CREATE, PERMISSIONS.SUPPLIERS_READ]}><SuppliersPage initialTab="orders" /></PermissionRoute>} />
    <Route path="suppliers/creditors" element={<PermissionRoute permissions={[PERMISSIONS.SUPPLIERS_READ, PERMISSIONS.PURCHASEORDERS_READ]}><CreditorsPage /></PermissionRoute>} />
    <Route path="debtors" element={<PermissionRoute module="sales"><DebtorsPage /></PermissionRoute>} />
    <Route path="expenses" element={<PermissionRoute permission={PERMISSIONS.SALES_READ}><ExpensesPage /></PermissionRoute>} />
    <Route path="pending-orders" element={<PermissionRoute module="sales"><PendingOrdersPage /></PermissionRoute>} />
    <Route path="pending-cancel-approvals" element={<PermissionRoute module="sales"><PendingCancelApprovalsPage /></PermissionRoute>} />
    <Route path="pre-order-pos" element={<PermissionRoute permission={PERMISSIONS.SALES_CREATE}><PreOrderPOSPage /></PermissionRoute>} />
    {branch && <Route path="goods-receipts" element={<PermissionRoute module="goodsreceipts"><GoodsReceiptsPage /></PermissionRoute>} />}
    {branch && <Route path="transfers" element={<PermissionRoute module="stock-transfers"><StockTransfersPage /></PermissionRoute>} />}
  </>;
}
