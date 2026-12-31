import { businessRoutes } from './businessRoutes';
import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import SuperadminLayout from '../layouts/superadmin/SuperadminLayout';

// ─── Lazily-loaded route components ─────────────────────────────────────────
// Each of these becomes its own chunk, fetched only when the route is visited.
// Guards, layouts and the login/landing pages stay eagerly imported above.
const DashboardPage = lazy(() => import('../pages/organizationadmin/ServiceDashboardPage'));
const ShopPage = lazy(() => import('../pages/organizationadmin/ShopPage'));
const StaffPage = lazy(() => import('../pages/organizationadmin/StaffPage'));
const StockPage = lazy(() => import('../pages/organizationadmin/StockPage'));
const CategoriesPage = lazy(() => import('../pages/organizationadmin/CategoriesPage'));
const JobSheetsPage = lazy(() => import('../pages/organizationadmin/JobSheetsPage'));
const PartsPage = lazy(() => import('../pages/organizationadmin/PartsPage'));
const InventoryPage = lazy(() => import('../pages/organizationadmin/InventoryPage'));
const CustomersPage = lazy(() => import('../pages/organizationadmin/CustomersPage'));
const WarrantyPage = lazy(() => import('../components/superadmin/warranty/WarrantyPage'));
const SuppliersPage = lazy(() => import('../pages/organizationadmin/SuppliersPage'));
const GoodsReceiptsPage = lazy(() => import('../pages/organizationadmin/GoodsReceiptsPage'));
const StockTransfersPage = lazy(() => import('../pages/organizationadmin/StockTransfersPage'));
const AccountingLayout = lazy(() => import('../pages/organizationadmin/accounting/AccountingLayout'));
const AccountingAccountsPage = lazy(() => import('../pages/organizationadmin/accounting/AccountingAccountsPage'));
const AccountingJournalsPage = lazy(() => import('../pages/organizationadmin/accounting/AccountingJournalsPage'));
const SystemUsagePage = lazy(() => import('../pages/organizationadmin/SystemUsagePage'));
const AIAnalyticsPage = lazy(() => import('../pages/organizationadmin/AIAnalyticsPage'));
const StockDashboardPage = lazy(() => import('../pages/organizationadmin/StockDashboardPage'));
const BarcodeGeneratorPage = lazy(() => import('../pages/organizationadmin/BarcodeGeneratorPage'));
const PaymentsPage = lazy(() => import('../pages/organizationadmin/PaymentsPage'));
const InvoicesPage = lazy(() => import('../pages/organizationadmin/InvoicesPage'));
const PublicInvoicePage = lazy(() => import('../pages/public/PublicInvoicePage'));
const NotificationSettings = lazy(() => import('../components/superadmin/notifications/NotificationSettings'));
const NotificationDashboard = lazy(() => import('../components/superadmin/notifications/NotificationDashboard'));
const PermissionsPage = lazy(() => import('../pages/organizationadmin/PermissionsPage'));
const RoleManagementPage = lazy(() => import('../pages/organizationadmin/RoleManagementPage'));
const OrganizationsPage = lazy(() => import('../pages/organizationadmin/OrganizationsPage'));
const SubscriptionsPage = lazy(() => import('../pages/organizationadmin/SubscriptionsPage'));
const SubscriptionCheckoutPage = lazy(() => import('../pages/organizationadmin/SubscriptionCheckoutPage'));
const PlatformRoleManagementPage = lazy(() => import('../pages/platformcontroladmin/PlatformRoleManagementPage'));
const WebsiteCmsLayout = lazy(() => import('../pages/organizationadmin/websitecms/WebsiteCmsLayout'));
const CmsSettingsPage = lazy(() => import('../pages/organizationadmin/websitecms/CmsSettingsPage'));
const CmsPagesPage = lazy(() => import('../pages/organizationadmin/websitecms/CmsPagesPage'));
const CmsBlogPage = lazy(() => import('../pages/organizationadmin/websitecms/CmsBlogPage'));
const CmsTestimonialsPage = lazy(() => import('../pages/organizationadmin/websitecms/CmsTestimonialsPage'));
const BranchSelectPage = lazy(() => import('../pages/auth/BranchSelectPage'));
const UnauthorizedPage = lazy(() => import('../pages/UnauthorizedPage'));
const BranchDashboardPage = lazy(() => import('../pages/organizationadmin/ServiceDashboardPage'));
const ProductsPage = lazy(() => import('../pages/branch/ProductsPage'));
const BranchCustomersPage = lazy(() => import('../pages/branch/CustomersPage'));
const BranchJobSheetsPage = lazy(() => import('../pages/branch/JobSheetsPage'));
const BranchWarrantyPage = lazy(() => import('../pages/branch/BranchWarrantyPage'));
const ProfilePage = lazy(() => import('../pages/organizationadmin/ProfilePage'));
const BranchBarcodeGeneratorPage = lazy(() => import('../pages/branch/BarcodeGeneratorPage'));
const OrgNotificationsPage = lazy(() => import('../pages/organizationadmin/NotificationsPage'));
const AdminLoginPage = lazy(() => import('../pages/auth/AdminLoginPage'));
const PlatformOverviewPage = lazy(() => import('../pages/platformcontroladmin/PlatformOverviewPage'));
const SupplierLogin = lazy(() => import('../pages/supplier/SupplierLogin'));
const SupplierRegister = lazy(() => import('../pages/supplier/SupplierRegister'));
const SupplierDashboard = lazy(() => import('../pages/supplier/SupplierDashboard'));
const SupplierPurchaseOrders = lazy(() => import('../pages/supplier/SupplierPurchaseOrders'));
const SupplierPurchaseOrderDetail = lazy(() => import('../pages/supplier/SupplierPurchaseOrderDetail'));
const SupplierProfile = lazy(() => import('../pages/supplier/SupplierProfile'));
const SupplierPayments = lazy(() => import('../pages/supplier/SupplierPayments'));
const CommunicationSettingsPage = lazy(() => import('../pages/organizationadmin/CommunicationSettingsPage'));
const WhatsAppSettingsPage = lazy(() => import('../pages/Settings/WhatsAppSettings'));
const WhatsAppAISettingsPage = lazy(() => import('../pages/Settings/WhatsAppAISettings'));
const OrganizationInbox = lazy(() => import('../pages/Messaging/OrganizationInbox'));
const CustomerChat = lazy(() => import('../pages/Messaging/CustomerChat'));
const FacebookLeadsPage = lazy(() => import('../pages/FacebookLeads/FacebookLeads'));
const FacebookLeadsSettingsPage = lazy(() => import('../pages/Settings/FacebookLeadsSettings'));
const LeadFormsPage = lazy(() => import('../pages/FacebookLeads/LeadFormsPage'));
const AttendancePage = lazy(() => import('../pages/organizationadmin/AttendancePage'));
const PayrollPage = lazy(() => import('../pages/organizationadmin/PayrollPage'));
const StaffAttendancePage = lazy(() => import('../pages/branch/StaffAttendancePage'));
const KioskAttendancePage = lazy(() => import('../pages/branch/KioskAttendancePage'));
const AddProductPage = lazy(() => import('../pages/organizationadmin/AddProductPage'));
const EditProductPage = lazy(() => import('../pages/organizationadmin/EditProductPage'));
const BranchStaffReportsPage = lazy(() => import('../pages/branch/BranchStaffReportsPage'));
const CrmTasksPage = lazy(() => import('../pages/organizationadmin/CrmTasksPage'));
const StaffSkillsPage = lazy(() => import('../pages/organizationadmin/StaffSkillsPage'));

import HomePage from '../pages/home/ServiceHomePage';
import { serviceRoutes } from './serviceRoutes';
// import MainLayout from '../layouts/main/MainLayout';
// import NotificationsPage from '../pages/superadmin/NotificationsPage';
// Super Admin Management Pages
import ProtectedRoute from './ProtectedRouteRedux';
import { PermissionRoute } from './PermissionRoute';
import IndustryFeatureRoute from './IndustryFeatureRoute';
import OrgFeatureRoute from './OrgFeatureRoute';
import LoginPage from '../pages/auth/LoginPage';
import { ROLES } from '../constants/roles';
import { LEAVE_MANAGEMENT_PERMISSIONS, PERMISSIONS } from '../store/types';
import BranchLayout from '../layouts/branch/BranchLayout';
import PlatformLayout from '../layouts/platform/PlatformLayout';
import AuthRedirect from './AuthRedirect';
// Supplier Portal Imports
import SupplierProtectedRoute from './SupplierProtectedRoute';
import SupplierLayout from '../layouts/supplier/SupplierLayout';
import ActivityLogsPage from '@/pages/organizationadmin/ActivityLogsPage';
import ProductUsagePage from '@/pages/organizationadmin/ProductUsagePage';
import SerialNumbersPage from '@/pages/organizationadmin/SerialNumbersPage';

/**
 * App Router
 *
 * Route Protection Strategy:
 * - /platform/* : SUPER_ADMIN only - Platform management (organizations, permissions, subscriptions)
 * - /superadmin/* : SUPER_ADMIN only - Operational dashboard and business management
 *
 * - /admin/* : ADMIN (organization admin) - manages their OWN business
 *   - No access to organization management
 *   - Can manage their business settings, staff, etc.
 *
 * - /:branchCode/* : MANAGER, STAFF (and higher roles)
 *   - Branch-level operations
 */

const AccountingTransactionsPage = lazy(() => import('../pages/organizationadmin/accounting/AccountingTransactionsPage'));
const AccountingSetupPage = lazy(() => import('../pages/organizationadmin/accounting/AccountingSetupPage'));
const AccountingGuidePage = lazy(() => import('../pages/organizationadmin/accounting/AccountingGuidePage'));
const AccountingPeriodsPage = lazy(() => import('../pages/organizationadmin/accounting/AccountingPeriodsPage'));
const AccountingBankReconPage = lazy(() => import('../pages/organizationadmin/accounting/AccountingBankReconPage'));
const LeaveManagementPage = lazy(() => import('../pages/organizationadmin/LeaveManagementPage'));
const StaffLeavePage = lazy(() => import('../pages/branch/StaffLeavePage'));

const SalesPage = lazy(() => import('../pages/organizationadmin/SalesPage'));
const ReportsPage = lazy(() => import('../pages/organizationadmin/ReportsPage'));
const AddonRequestsPage = lazy(() => import('../pages/admin/AddonRequestsPage'));
const PublicBillPage = lazy(() => import('../pages/public/PublicBillPage'));
const ReturnsPage = lazy(() => import('../pages/organizationadmin/ReturnsPage'));
const POSPage = lazy(() => import('../pages/branch/POSPage'));
const QuickPOSPage = lazy(() => import('../pages/branch/QuickPOSPage'));
const CustomerDisplayPage = lazy(() => import('../pages/branch/CustomerDisplayPage'));
const BranchAddonRequestsPage = lazy(() => import('../pages/branch/AddonRequestsPage'));
const BranchSalesPage = lazy(() => import('../pages/branch/BranchSalesPage'));
const BranchSaleJobsPage = lazy(() => import('../pages/branch/SaleJobsPage'));
const BranchReturnsPage = lazy(() => import('../pages/branch/ReturnsPage'));
const InstallmentsPage = lazy(() => import('../pages/branch/InstallmentsPage'));
const CreateInstallmentPlanPage = lazy(() => import('../pages/branch/CreateInstallmentPlanPage'));
const InstallmentDetailPage = lazy(() => import('../pages/branch/InstallmentDetailPage'));
const EditInstallmentPlanPage = lazy(() => import('../pages/branch/EditInstallmentPlanPage'));
const EditCustomerFinancialDetailsPage = lazy(() => import('../pages/branch/EditCustomerFinancialDetailsPage'));
const AddCustomerFinancialDetailsPage = lazy(() => import('../pages/branch/AddCustomerFinancialDetailsPage'));
const AdvancePaymentsPage = lazy(() => import('../pages/branch/AdvancePaymentsPage'));
const OrgAdvancePaymentsPage = lazy(() => import('../pages/organizationadmin/AdvancePaymentsPage'));
const CashDrawerPage = lazy(() => import('../pages/branch/CashDrawerPage'));
const CashDrawerOverviewPage = lazy(() => import('../pages/organizationadmin/CashDrawerOverviewPage'));
const DiscountsPage = lazy(() => import('../pages/organizationadmin/DiscountsPage'));
const FreeOffersPage = lazy(() => import('../pages/organizationadmin/FreeOffersPage'));
const POSSettingsPage = lazy(() => import('../pages/organizationadmin/POSSettingsPage'));
import AllOrdersPage from '@/pages/organizationadmin/AllOrdersPage';
import BranchAllOrdersPage from '@/pages/branch/BranchAllOrdersPage';

const AppRouter = () => (
  <Suspense
    fallback={
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
      </div>
    }
  >
  <Routes>

        <Route path='/' element={<HomePage />} />

      <Route path="/customer-chat/:businessId" element={<CustomerChat />} />
      <Route path="/login" element={<AuthRedirect><LoginPage /></AuthRedirect>} />
      <Route path="/admin/login" element={<AuthRedirect><AdminLoginPage /></AuthRedirect>} />
      <Route path="/select-branch" element={<BranchSelectPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="/invoice/:shareToken" element={<PublicInvoicePage />} />

      <Route path="/supplier/login" element={<AuthRedirect><SupplierLogin /></AuthRedirect>} />
      <Route path="/supplier/register" element={<AuthRedirect><SupplierRegister /></AuthRedirect>} />

      <Route
        path="/supplier"
        element={
          <SupplierProtectedRoute>
            <SupplierLayout />
          </SupplierProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/supplier/dashboard" replace />} />
        <Route path="dashboard" element={<SupplierDashboard />} />
        <Route path="purchase-orders" element={<SupplierPurchaseOrders />} />
        <Route path="purchase-orders/:id" element={<SupplierPurchaseOrderDetail />} />
        <Route path="payments" element={<SupplierPayments />} />
        <Route path="profile" element={<SupplierProfile />} />
      </Route>

      <Route
        path="/superadmin"
        element={
          <ProtectedRoute
            allowedRoles={[ROLES.ADMIN]}
            allowedRoleNames={['ADMIN']}
            requireSuperAdmin={false}
          >
            <SuperadminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/superadmin/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        {serviceRoutes()}
        {businessRoutes()}
        <Route path="system-usage" element={<SystemUsagePage />} />

        <Route path="shops/management" element={
          <PermissionRoute module="locations">
            <ShopPage />
          </PermissionRoute>
        } />
        <Route path="staff/management" element={
          <PermissionRoute module="users">
            <StaffPage />
          </PermissionRoute>
        } />
        <Route path="stock/management" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute module="products">
            <StockPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />
        <Route path="stock/management/add" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute permission={PERMISSIONS.PRODUCTS_CREATE}>
            <AddProductPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />
        <Route path="stock/management/edit/:productId" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute permission={PERMISSIONS.PRODUCTS_UPDATE}>
            <EditProductPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />
        <Route path="stock/dashboard" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute permission={PERMISSIONS.INVENTORY_READ}>
            <StockDashboardPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />
        <Route path="stock/barcodes" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute module="products">
            <BarcodeGeneratorPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />
        <Route path="categories/management" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute module="productcategories">
            <CategoriesPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />

        <Route path="job-sheets/monitor" element={
          <PermissionRoute module="jobsheets">
            <IndustryFeatureRoute feature="jobsheets">
              <JobSheetsPage />
            </IndustryFeatureRoute>
          </PermissionRoute>
        } />

        <Route path="parts/management" element={
          <PermissionRoute module="parts">
            <IndustryFeatureRoute feature="parts">
              <PartsPage />
            </IndustryFeatureRoute>
          </PermissionRoute>
        } />
        <Route path="payments/management" element={
          <PermissionRoute module="payments">
            <PaymentsPage />
          </PermissionRoute>
        } />
        <Route path="invoices" element={
          <PermissionRoute module="invoices">
            <InvoicesPage />
          </PermissionRoute>
        } />

        <Route path="inventory/monitor" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute module="inventory">
            <InventoryPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />
        <Route path="customers/management" element={
          <PermissionRoute module="customers">
            <CustomersPage />
          </PermissionRoute>
        } />
        <Route path="crm-tasks" element={
          <PermissionRoute module="crm">
            <CrmTasksPage />
          </PermissionRoute>
        } />

        <Route path="staff-skills" element={
          <PermissionRoute module="staff">
            <StaffSkillsPage />
          </PermissionRoute>
        } />

        <Route path="warranty/management" element={
          <PermissionRoute module="warranty">
            <OrgFeatureRoute feature="warranty">
              <WarrantyPage />
            </OrgFeatureRoute>
          </PermissionRoute>
        } />
        <Route path="suppliers/management" element={
          <PermissionRoute
            permissions={[
              PERMISSIONS.SUPPLIERS_READ,
              PERMISSIONS.SUPPLIERS_CREATE,
              PERMISSIONS.PURCHASEORDERS_READ,
              PERMISSIONS.PURCHASEORDERS_CREATE,
            ]}
          >
            <SuppliersPage />
          </PermissionRoute>
        } />
        <Route path="goods-receipts" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute module="goodsreceipts">
            <GoodsReceiptsPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />
        <Route path="product-usage" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute module="inventory">
            <ProductUsagePage />
          </PermissionRoute></IndustryFeatureRoute>
        } />
        <Route path="serials" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute module="inventory">
            <SerialNumbersPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />

        <Route path="transfers" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute module="stock-transfers">
            <StockTransfersPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />
        <Route path="accounting" element={
          <PermissionRoute module="accounting"><AccountingLayout />
          </PermissionRoute>
        }>
          <Route index element={<AccountingAccountsPage />} />
          <Route path="journals" element={<AccountingJournalsPage />} />
          <Route path="mapping" element={<AccountingTransactionsPage />} />
          <Route path="setup" element={<AccountingSetupPage />} />
          <Route path="guide" element={<AccountingGuidePage />} />
          <Route path="periods" element={<AccountingPeriodsPage />} />
          <Route path="bank-recon" element={<AccountingBankReconPage />} />

        </Route>

        <Route path="activity-logs" element={
          <PermissionRoute permission={PERMISSIONS.ACTIVITYLOGS_READ}>
            <ActivityLogsPage />
          </PermissionRoute>
        } />
        <Route path="ai-analytics" element={
          <PermissionRoute module="aianalytics">
            <AIAnalyticsPage />
          </PermissionRoute>
        } />

        <Route path="notifications/dashboard" element={
          <PermissionRoute module="notifications">
            <NotificationDashboard />
          </PermissionRoute>
        } />
        <Route path="notifications/settings" element={
          <PermissionRoute permission={PERMISSIONS.NOTIFICATIONS_MANAGE}>
            <NotificationSettings />
          </PermissionRoute>
        } />
        <Route path="roles/management" element={
          <PermissionRoute module="roles">
            <RoleManagementPage />
          </PermissionRoute>
        } />

        <Route path="communication/settings" element={
          <PermissionRoute module="communication">
            <CommunicationSettingsPage />
          </PermissionRoute>
        } />
        <Route path="communication/whatsapp" element={
          <PermissionRoute permissions={[PERMISSIONS.WHATSAPP_VIEW, PERMISSIONS.COMMUNICATION_VIEW]}>
            <WhatsAppSettingsPage />
          </PermissionRoute>
        } />
        <Route path="communication/whatsapp/ai" element={
          <PermissionRoute permissions={[PERMISSIONS.WHATSAPP_VIEW, PERMISSIONS.COMMUNICATION_VIEW]}>
            <WhatsAppAISettingsPage />
          </PermissionRoute>
        } />
        <Route path="communication/whatsapp/inbox" element={<Navigate to="/superadmin/messaging/customer?channel=whatsapp" replace />} />
        <Route path="messaging/customer" element={<OrganizationInbox kind="customer" />} />
        <Route path="messaging/staff" element={<OrganizationInbox kind="staff" />} />

        <Route path="facebook-leads" element={
          <PermissionRoute permissions={[PERMISSIONS.FACEBOOK_LEADS_VIEW, PERMISSIONS.FACEBOOK_LEADS_MANAGE]}>
            <FacebookLeadsPage />
          </PermissionRoute>
        } />
        <Route path="facebook-leads/settings" element={
          <PermissionRoute permissions={[PERMISSIONS.FACEBOOK_LEADS_VIEW, PERMISSIONS.FACEBOOK_LEADS_MANAGE]}>
            <FacebookLeadsSettingsPage />
          </PermissionRoute>
        } />
        <Route path="facebook-leads/forms" element={
          <PermissionRoute permissions={[PERMISSIONS.FACEBOOK_LEADS_VIEW, PERMISSIONS.FACEBOOK_LEADS_MANAGE]}>
            <LeadFormsPage />
          </PermissionRoute>
        } />
        <Route path="website" element={
          <PermissionRoute module="cms">
            <WebsiteCmsLayout />
          </PermissionRoute>
        }>
          <Route index element={<CmsSettingsPage />} />
          <Route path="pages" element={<CmsPagesPage />} />
          <Route path="blog" element={<CmsBlogPage />} />
          <Route path="testimonials" element={<CmsTestimonialsPage />} />
        </Route>

        <Route path="attendance" element={
          <PermissionRoute module="attendance">
            <AttendancePage />
          </PermissionRoute>
        } />
        <Route path="leave" element={<PermissionRoute permissions={LEAVE_MANAGEMENT_PERMISSIONS}><LeaveManagementPage /></PermissionRoute>} />
        <Route path="payroll" element={
          <PermissionRoute module="payroll">
            <PayrollPage />
          </PermissionRoute>
        } />
        <Route path="profile" element={<ProfilePage />} />

        <Route path="subscription/checkout" element={<SubscriptionCheckoutPage />} />
        <Route path="settings" element={<div className="p-6 bg-white rounded-lg shadow-sm border border-gray-200"><h2 className="text-2xl font-bold text-gray-900">Settings - Coming Soon</h2></div>} />

<Route path="quick-pos" element={
          <PermissionRoute permission={PERMISSIONS.SALES_CREATE}>
            <QuickPOSPage />
          </PermissionRoute>
        } />
<Route path="cash-drawer" element={
          <PermissionRoute permission={PERMISSIONS.SALES_READ}>
            <CashDrawerOverviewPage />
          </PermissionRoute>
        } />
<Route path="sales/monitor" element={
          <PermissionRoute module="sales">
            <SalesPage />
          </PermissionRoute>
        } />
<Route path="orders/monitor" element={
          <PermissionRoute module="sales">
            <AllOrdersPage />
          </PermissionRoute>
        } />
<Route path="sales" element={
          <PermissionRoute module="sales">
            <SalesPage />
          </PermissionRoute>
        } />
<Route path="advance-payments" element={
          <PermissionRoute module="sales">
            <OrgAdvancePaymentsPage />
          </PermissionRoute>
        } />
<Route path="sale-jobs/monitor" element={
          <PermissionRoute module="salejobs">
            <BranchSaleJobsPage />
          </PermissionRoute>
        } />
<Route path="installments" element={
          <PermissionRoute module="installments">
            <InstallmentsPage />
          </PermissionRoute>
        } />
<Route path="installments/create" element={
          <PermissionRoute module="installments">
            <CreateInstallmentPlanPage />
          </PermissionRoute>
        } />
<Route path="installments/:id" element={
          <PermissionRoute module="installments">
            <InstallmentDetailPage />
          </PermissionRoute>
        } />
<Route path="installments/:id/edit" element={
          <PermissionRoute module="installments">
            <EditInstallmentPlanPage />
          </PermissionRoute>
        } />
<Route path="addon-requests" element={
          <PermissionRoute permission={PERMISSIONS.PRODUCTS_READ}>
            <AddonRequestsPage />
          </PermissionRoute>
        } />
<Route path="reports" element={
          <PermissionRoute permissions={[PERMISSIONS.REPORTS_VIEW, PERMISSIONS.REPORTS_EXPORT]}>
            <ReportsPage />
          </PermissionRoute>
        } />
<Route path="returns" element={
          <PermissionRoute module="productreturns">
            <ReturnsPage />
          </PermissionRoute>
        } />
<Route path="discounts" element={
          <PermissionRoute module="products">
            <DiscountsPage />
          </PermissionRoute>
        } />
<Route path="free-offers" element={
          <PermissionRoute module="products">
            <FreeOffersPage />
          </PermissionRoute>
        } />
<Route path="pos/settings" element={<PermissionRoute permission={PERMISSIONS.SALES_CREATE}><POSSettingsPage /></PermissionRoute>} />
</Route>

      <Route
        path="/platform"
        element={
          <ProtectedRoute
            allowedRoles={[ROLES.SUPER_ADMIN]}
            allowedRoleNames={['SUPER_ADMIN']}
            requireSuperAdmin={true}
          >
            <PlatformLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/platform/overview" replace />} />
        <Route path="overview" element={<PlatformOverviewPage />} />
        <Route path="permissions" element={<PermissionsPage />} />
        <Route path="roles" element={<PlatformRoleManagementPage />} />
        <Route path="organizations" element={<OrganizationsPage />} />
        <Route path="subscriptions" element={<SubscriptionsPage />} />
        <Route path="settings" element={<div className="p-6 bg-white rounded-lg shadow-sm border border-gray-200"><h2 className="text-2xl font-bold text-gray-900">Platform Settings - Coming Soon</h2></div>} />
      </Route>

      <Route
        path="/:branchCode"
        element={
          // <ProtectedRoute allowedRoles={[ROLES.MANAGER,ROLES.SUPER_ADMIN]}>
            <BranchLayout />
          // </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<BranchDashboardPage />} />
        <Route path="messaging/customer" element={<OrganizationInbox kind="customer" />} />
        <Route path="messaging/staff" element={<OrganizationInbox kind="staff" />} />
        {serviceRoutes()}
        {businessRoutes(true)}
        <Route path="system-usage" element={<SystemUsagePage />} />

        <Route path="products" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute module="products">
            <ProductsPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />
        <Route path="products/add" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute permission={PERMISSIONS.PRODUCTS_CREATE}>
            <AddProductPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />
        <Route path="products/edit/:productId" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute permission={PERMISSIONS.PRODUCTS_UPDATE}>
            <EditProductPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />

        <Route path="notifications" element={
          <OrgNotificationsPage />
        } />
        <Route path="customers" element={
          <PermissionRoute module="customers">
            <BranchCustomersPage />
          </PermissionRoute>
        } />
        <Route path="crm-tasks" element={
          <PermissionRoute module="crm">
            <CrmTasksPage />
          </PermissionRoute>
        } />

        <Route path="staff-skills" element={
          <PermissionRoute module="staff">
            <StaffSkillsPage />
          </PermissionRoute>
        } />

        <Route path="jobsheets" element={
          <PermissionRoute module="jobsheets">
            <IndustryFeatureRoute feature="jobsheets">
              <BranchJobSheetsPage />
            </IndustryFeatureRoute>
          </PermissionRoute>
        } />

        <Route path="parts" element={
          <PermissionRoute module="parts">
            <IndustryFeatureRoute feature="parts">
              <PartsPage />
            </IndustryFeatureRoute>
          </PermissionRoute>
        } />

        <Route path="warranty" element={
          <PermissionRoute module="warranty">
            <OrgFeatureRoute feature="warranty">
              <BranchWarrantyPage />
            </OrgFeatureRoute>
          </PermissionRoute>
        } />

        <Route path="barcodes" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute module="products">
            <BranchBarcodeGeneratorPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />
        <Route path="stock/dashboard" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute permission={PERMISSIONS.INVENTORY_READ}>
            <StockDashboardPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />
        <Route path="product-usage" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute module="inventory">
            <ProductUsagePage />
          </PermissionRoute></IndustryFeatureRoute>
        } />
        <Route path="serials" element={
          <IndustryFeatureRoute feature="inventory"><PermissionRoute module="inventory">
            <SerialNumbersPage />
          </PermissionRoute></IndustryFeatureRoute>
        } />
        <Route path="website" element={
          <PermissionRoute module="cms">
            <WebsiteCmsLayout />
          </PermissionRoute>
        }>
          <Route index element={<CmsSettingsPage />} />
          <Route path="pages" element={<CmsPagesPage />} />
          <Route path="blog" element={<CmsBlogPage />} />
          <Route path="testimonials" element={<CmsTestimonialsPage />} />
        </Route>

        <Route path="facebook-leads" element={
          <PermissionRoute permissions={[PERMISSIONS.FACEBOOK_LEADS_VIEW, PERMISSIONS.FACEBOOK_LEADS_MANAGE]}>
            <FacebookLeadsPage />
          </PermissionRoute>
        } />
        <Route path="facebook-leads/settings" element={
          <PermissionRoute permissions={[PERMISSIONS.FACEBOOK_LEADS_VIEW, PERMISSIONS.FACEBOOK_LEADS_MANAGE]}>
            <FacebookLeadsSettingsPage />
          </PermissionRoute>
        } />
        <Route path="facebook-leads/forms" element={
          <PermissionRoute permissions={[PERMISSIONS.FACEBOOK_LEADS_VIEW, PERMISSIONS.FACEBOOK_LEADS_MANAGE]}>
            <LeadFormsPage />
          </PermissionRoute>
        } />
        <Route path="attendance" element={<StaffAttendancePage />} />
        <Route path="leave" element={<PermissionRoute module="leave"><StaffLeavePage /></PermissionRoute>} />
        <Route path="team-leave" element={<PermissionRoute permissions={LEAVE_MANAGEMENT_PERMISSIONS}><LeaveManagementPage /></PermissionRoute>} />
        <Route path="attendance/kiosk" element={<KioskAttendancePage />} />
        <Route path="staff-reports" element={<BranchStaffReportsPage />} />
        <Route path="suppliers/management" element={
          <PermissionRoute
            permissions={[
              PERMISSIONS.SUPPLIERS_READ,
              PERMISSIONS.SUPPLIERS_CREATE,
              PERMISSIONS.PURCHASEORDERS_READ,
              PERMISSIONS.PURCHASEORDERS_CREATE,
            ]}
          >
            <SuppliersPage />
          </PermissionRoute>
        } />
        <Route path="accounting" element={
          <PermissionRoute module="accounting"><AccountingLayout />
          </PermissionRoute>
        }>
          <Route index element={<AccountingAccountsPage />} />
          <Route path="journals" element={<AccountingJournalsPage />} />
          <Route path="mapping" element={<AccountingTransactionsPage />} />
          <Route path="setup" element={<AccountingSetupPage />} />
          <Route path="guide" element={<AccountingGuidePage />} />
          <Route path="periods" element={<AccountingPeriodsPage />} />
          <Route path="bank-recon" element={<AccountingBankReconPage />} />

        </Route>
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<div className="p-6 bg-white rounded-lg shadow-sm border border-gray-200"><h2 className="text-2xl font-bold text-gray-900">Settings - Coming Soon</h2></div>} />

<Route path="pos" element={
          <PermissionRoute permission={PERMISSIONS.SALES_CREATE}>
            <POSPage />
          </PermissionRoute>
        } />
<Route path="quick-pos" element={
          <PermissionRoute permission={PERMISSIONS.SALES_CREATE}>
            <QuickPOSPage />
          </PermissionRoute>
        } />
<Route path="addon-requests" element={
          <PermissionRoute permission={PERMISSIONS.PRODUCTS_READ}>
            <BranchAddonRequestsPage />
          </PermissionRoute>
        } />
<Route path="sales" element={
          <PermissionRoute module="sales">
            <BranchSalesPage />
          </PermissionRoute>
        } />
<Route path="advance-payments" element={
          <PermissionRoute module="sales">
            <AdvancePaymentsPage />
          </PermissionRoute>
        } />
<Route path="orders" element={
          <PermissionRoute module="sales">
            <BranchAllOrdersPage />
          </PermissionRoute>
        } />
<Route path="cash-drawer" element={
          <PermissionRoute permission={PERMISSIONS.SALES_CREATE}>
            <CashDrawerPage />
          </PermissionRoute>
        } />
<Route path="customers/:customerId/financial-details/edit" element={
          <PermissionRoute permission={PERMISSIONS.CUSTOMER_FINANCIALS_UPDATE}>
            <EditCustomerFinancialDetailsPage />
          </PermissionRoute>
        } />
<Route path="customers/:customerId/financial-details/add" element={
          <PermissionRoute permission={PERMISSIONS.CUSTOMER_FINANCIALS_CREATE}>
            <AddCustomerFinancialDetailsPage />
          </PermissionRoute>
        } />
<Route path="sale-jobs" element={
          <PermissionRoute module="salejobs">
            <BranchSaleJobsPage />
          </PermissionRoute>
        } />
<Route path="returns" element={
          <PermissionRoute module="productreturns">
            <BranchReturnsPage />
          </PermissionRoute>
        } />
<Route path="installments" element={
          <PermissionRoute permission={PERMISSIONS.INSTALLMENTS_READ}>
            <InstallmentsPage />
          </PermissionRoute>
        } />
<Route path="installments/create" element={
          <PermissionRoute permission={PERMISSIONS.INSTALLMENTS_CREATE}>
            <CreateInstallmentPlanPage />
          </PermissionRoute>
        } />
<Route path="installments/:id" element={
          <PermissionRoute permission={PERMISSIONS.INSTALLMENTS_READ}>
            <InstallmentDetailPage />
          </PermissionRoute>
        } />
<Route path="installments/:id/edit" element={
          <PermissionRoute permission={PERMISSIONS.INSTALLMENTS_UPDATE}>
            <EditInstallmentPlanPage />
          </PermissionRoute>
        } />
</Route>

      <Route path="*" element={<Navigate to="/unauthorized" replace />} />
    <Route path="/bill/:shareToken" element={<PublicBillPage />} />
<Route path="/pos/customer-display" element={<CustomerDisplayPage />} />
</Routes>
  </Suspense>
);

export default AppRouter;