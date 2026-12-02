import { lazy } from 'react';
import { Route } from 'react-router-dom';
import { PermissionRoute } from './PermissionRoute';
import IndustryFeatureRoute from './IndustryFeatureRoute';

const RentalLayout = lazy(() => import('../pages/organizationadmin/rental/RentalLayout'));
const RentalDashboardPage = lazy(() => import('../pages/organizationadmin/rental/RentalDashboardPage'));
const RentalFleetPage = lazy(() => import('../pages/organizationadmin/rental/RentalFleetPage'));
const VehicleFormPage = lazy(() => import('../pages/organizationadmin/rental/VehicleFormPage'));
const RentalBookingsPage = lazy(() => import('../pages/organizationadmin/rental/RentalBookingsPage'));
const RentalEquipmentPage = lazy(() => import('../pages/organizationadmin/rental/RentalEquipmentPage'));
const RentalMaintenancePage = lazy(() => import('../pages/organizationadmin/rental/RentalMaintenancePage'));
const RentalFuelPage = lazy(() => import('../pages/organizationadmin/rental/RentalFuelPage'));
const RentalClaimsPage = lazy(() => import('../pages/organizationadmin/rental/RentalClaimsPage'));
const RentalPricingPage = lazy(() => import('../pages/organizationadmin/rental/RentalPricingPage'));
const RentalDriverLicensesPage = lazy(() => import('../pages/organizationadmin/rental/RentalDriverLicensesPage'));
const GarageLayout = lazy(() => import('../pages/organizationadmin/garage/GarageLayout'));
const GarageEstimatesPage = lazy(() => import('../pages/organizationadmin/garage/GarageEstimatesPage'));
const GarageVehiclesPage = lazy(() => import('../pages/organizationadmin/garage/GarageVehiclesPage'));
const GarageRemindersPage = lazy(() => import('../pages/organizationadmin/garage/GarageRemindersPage'));
const CarWashLayout = lazy(() => import('../pages/organizationadmin/carwash/CarWashLayout'));
const CarWashQueuePage = lazy(() => import('../pages/organizationadmin/carwash/CarWashQueuePage'));
const CarWashServicesPage = lazy(() => import('../pages/organizationadmin/carwash/CarWashServicesPage'));
const CarWashMembershipsPage = lazy(() => import('../pages/organizationadmin/carwash/CarWashMembershipsPage'));
const CarWashPerformancePage = lazy(() => import('../pages/organizationadmin/carwash/CarWashPerformancePage'));
const AppointmentsPage = lazy(() => import('../pages/organizationadmin/AppointmentsPage'));
const TowingPage = lazy(() => import('../pages/organizationadmin/TowingPage'));

// Return Route elements directly: React Router requires them as Routes children.
// Both portals use identical paths, industry checks and API module permissions.
export function serviceRoutes() {
  return <>
    <Route path="rental" element={<PermissionRoute module="rental"><IndustryFeatureRoute feature="rental"><RentalLayout /></IndustryFeatureRoute></PermissionRoute>}>
      <Route index element={<RentalDashboardPage />} />
      <Route path="fleet" element={<RentalFleetPage />} />
      <Route path="fleet/new" element={<VehicleFormPage />} />
      <Route path="fleet/:vehicleId/edit" element={<VehicleFormPage />} />
      <Route path="equipment" element={<RentalEquipmentPage />} />
      <Route path="bookings" element={<RentalBookingsPage />} />
      <Route path="maintenance" element={<RentalMaintenancePage />} />
      <Route path="fuel" element={<RentalFuelPage />} />
      <Route path="claims" element={<RentalClaimsPage />} />
      <Route path="pricing" element={<RentalPricingPage />} />
      <Route path="licenses" element={<RentalDriverLicensesPage />} />
    </Route>
    <Route path="garage" element={<PermissionRoute module="garage"><IndustryFeatureRoute feature="garage"><GarageLayout /></IndustryFeatureRoute></PermissionRoute>}>
      <Route index element={<GarageEstimatesPage />} />
      <Route path="vehicles" element={<GarageVehiclesPage />} />
      <Route path="reminders" element={<GarageRemindersPage />} />
    </Route>
    <Route path="carwash" element={<PermissionRoute module="carwash"><IndustryFeatureRoute feature="carwash"><CarWashLayout /></IndustryFeatureRoute></PermissionRoute>}>
      <Route index element={<CarWashQueuePage />} />
      <Route path="services" element={<CarWashServicesPage />} />
      <Route path="memberships" element={<CarWashMembershipsPage />} />
      <Route path="performance" element={<CarWashPerformancePage />} />
    </Route>
    <Route path="appointments" element={<PermissionRoute module="appointment"><IndustryFeatureRoute feature="appointment"><AppointmentsPage /></IndustryFeatureRoute></PermissionRoute>} />
    <Route path="towing" element={<PermissionRoute module="towing"><IndustryFeatureRoute feature="towing"><TowingPage /></IndustryFeatureRoute></PermissionRoute>} />
  </>;
}
