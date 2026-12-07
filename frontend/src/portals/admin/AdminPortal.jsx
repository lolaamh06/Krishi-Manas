import { Route, Routes } from 'react-router';
import AdminLayout from '../../app/layouts/AdminLayout.jsx';
import NotFound from '../../app/NotFound.jsx';
import { RequireRole } from '../../shared/api/auth.jsx';
import { Skeleton } from '../../shared/ui/Skeleton.jsx';
import Analytics from './pages/Analytics.jsx';
import Broadcasts from './pages/Broadcasts.jsx';
import CaseDetail from './pages/CaseDetail.jsx';
import Cases from './pages/Cases.jsx';
import Command from './pages/Command.jsx';
import FarmerDetail from './pages/FarmerDetail.jsx';
import Farmers from './pages/Farmers.jsx';
import Login from './pages/Login.jsx';
import MitraDetail from './pages/MitraDetail.jsx';
import Mitras from './pages/Mitras.jsx';
import Notifications from './pages/Notifications.jsx';
import Profile from './pages/Profile.jsx';
import Reassignments from './pages/Reassignments.jsx';
import Reports from './pages/Reports.jsx';
import Schemes from './pages/Schemes.jsx';
import Settings from './pages/Settings.jsx';

function Guarded() {
  return (
    <RequireRole role="admin" loading={<Skeleton className="m-4 h-64" />}>
      <AdminLayout />
    </RequireRole>
  );
}

/** Admin portal bundle: loaded only when an /admin route is opened. */
export default function AdminPortal() {
  return (
    <Routes>
      <Route path="login" element={<Login />} />
      <Route element={<Guarded />}>
        <Route index element={<Command />} />
        <Route path="farmers" element={<Farmers />} />
        <Route path="farmers/:id" element={<FarmerDetail />} />
        <Route path="mitras" element={<Mitras />} />
        <Route path="mitras/:id" element={<MitraDetail />} />
        <Route path="cases" element={<Cases />} />
        <Route path="cases/:id" element={<CaseDetail />} />
        <Route path="reassignments" element={<Reassignments />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="schemes" element={<Schemes />} />
        <Route path="broadcasts" element={<Broadcasts />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
