import { Route, Routes } from 'react-router';
import MitraLayout from '../../app/layouts/MitraLayout.jsx';
import NotFound from '../../app/NotFound.jsx';
import { RequireRole } from '../../shared/api/auth.jsx';
import { Skeleton } from '../../shared/ui/Skeleton.jsx';
import Analytics from './pages/Analytics.jsx';
import CaseDetail from './pages/CaseDetail.jsx';
import Cases from './pages/Cases.jsx';
import Dashboard from './pages/Dashboard.jsx';
import FarmerDetail from './pages/FarmerDetail.jsx';
import Farmers from './pages/Farmers.jsx';
import Login from './pages/Login.jsx';
import Notifications from './pages/Notifications.jsx';
import Profile from './pages/Profile.jsx';
import Register from './pages/Register.jsx';
import Tasks from './pages/Tasks.jsx';

function Guarded() {
  return (
    <RequireRole role="mitra" loading={<Skeleton className="m-4 h-64" />}>
      <MitraLayout />
    </RequireRole>
  );
}

/** Mitra portal bundle: loaded only when a /mitra route is opened. */
export default function MitraPortal() {
  return (
    <Routes>
      <Route path="login" element={<Login />} />
      <Route path="register" element={<Register />} />
      <Route element={<Guarded />}>
        <Route index element={<Dashboard />} />
        <Route path="cases" element={<Cases />} />
        <Route path="cases/:id" element={<CaseDetail />} />
        <Route path="farmers" element={<Farmers />} />
        <Route path="farmers/:id" element={<FarmerDetail />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
