import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AdminDashboard } from '../features/admin/AdminDashboard';
import { AdminLayout } from '../features/admin/AdminLayout';
import { AdminOwners } from '../features/admin/AdminOwners';
import { AdminProperties } from '../features/admin/AdminProperties';
import { AnnouncementsPage } from '../features/announcements/AnnouncementsPage';
import { BankPage } from '../features/bank/BankPage';
import { FoodPage } from '../features/food/FoodPage';
import { LoginPage } from '../features/auth/LoginPage';
import { HomePage } from '../features/home/HomePage';
import { ManagersPage } from '../features/managers/ManagersPage';
import { MoneyPage } from '../features/money/MoneyPage';
import { MorePage } from '../features/owner/MorePage';
import { OwnerLayout } from '../features/owner/OwnerLayout';
import { PropertiesPage } from '../features/property/PropertiesPage';
import { PropertyFormPage } from '../features/property/PropertyForm';
import { RoomsPage } from '../features/rooms/RoomsPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { TenantComplaints } from '../features/tenantApp/TenantComplaints';
import { TenantHome } from '../features/tenantApp/TenantHome';
import { TenantLayout } from '../features/tenantApp/TenantLayout';
import { TenantPayments } from '../features/tenantApp/TenantPayments';
import { TenantsPage } from '../features/tenants/TenantsPage';
import '../lib/i18n';
import { useSession } from '../lib/session';

export function App() {
  const signedIn = useSession((s) => s.refresh !== null);
  // Only chooses the screens; the backend is what refuses what a role may not do.
  const role = useSession((s) => s.user?.role);
  if (!signedIn) return <LoginPage />;

  return (
    <BrowserRouter>
      <Routes>
        {role === 'admin' ? (
          <Route element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="properties" element={<AdminProperties />} />
            <Route path="owners" element={<AdminOwners />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        ) : role === 'tenant' ? (
          <Route element={<TenantLayout />}>
            <Route index element={<TenantHome />} />
            <Route path="payments" element={<TenantPayments />} />
            <Route path="food" element={<FoodPage />} />
            <Route path="announcements" element={<AnnouncementsPage />} />
            <Route path="complaints" element={<TenantComplaints />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        ) : (
          <Route element={<OwnerLayout />}>
            <Route index element={<HomePage />} />
            <Route path="rooms" element={<RoomsPage />} />
            <Route path="tenants" element={<TenantsPage />} />
            <Route path="money" element={<MoneyPage />} />
            <Route path="more" element={<MorePage />} />
            <Route path="managers" element={<ManagersPage />} />
            <Route path="bank" element={<BankPage />} />
            <Route path="food" element={<FoodPage />} />
            <Route path="announcements" element={<AnnouncementsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="properties" element={<PropertiesPage />} />
            <Route path="properties/new" element={<PropertyFormPage />} />
            <Route path="properties/:id" element={<PropertyFormPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        )}
      </Routes>
    </BrowserRouter>
  );
}
