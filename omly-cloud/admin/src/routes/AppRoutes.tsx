/* Route table: public /login, everything else behind the shell + auth guard. */
import { Navigate, Route, Routes } from 'react-router-dom';
import { Shell } from '@/components/Shell';
import { RequireAuth } from './RequireAuth';
import { LoginPage } from '@/features/auth/LoginPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { LicensesPage } from '@/features/licenses/LicensesPage';
import { DevicesPage } from '@/features/devices/DevicesPage';
import { BlockedPage } from '@/features/blocked/BlockedPage';
import { UsersPage } from '@/features/users/UsersPage';
import { PlansPage } from '@/features/plans/PlansPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <Shell />
          </RequireAuth>
        }
      >
        <Route path="/" element={<DashboardPage />} />
        <Route path="/licenses" element={<LicensesPage />} />
        <Route path="/devices" element={<DevicesPage />} />
        <Route path="/blocked" element={<BlockedPage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/plans" element={<PlansPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
