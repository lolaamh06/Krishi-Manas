import { Route, Routes } from 'react-router';
import FarmerLayout from '../../app/layouts/FarmerLayout.jsx';
import NotFound from '../../app/NotFound.jsx';
import { RequireRole } from '../../shared/api/auth.jsx';
import { Skeleton } from '../../shared/ui/Skeleton.jsx';
import CheckIn from './pages/CheckIn.jsx';
import Documents from './pages/Documents.jsx';
import History from './pages/History.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Messages from './pages/Messages.jsx';
import Notifications from './pages/Notifications.jsx';
import Profile from './pages/Profile.jsx';
import Register from './pages/Register.jsx';
import Schemes from './pages/Schemes.jsx';

function Guarded() {
  return (
    <RequireRole role="farmer" loading={<Skeleton className="m-4 h-64" />}>
      <FarmerLayout />
    </RequireRole>
  );
}

/** Farmer portal bundle: loaded only when a /farmer route is opened. */
export default function FarmerPortal() {
  return (
    <Routes>
      <Route path="login" element={<Login />} />
      <Route path="register" element={<Register />} />
      <Route element={<Guarded />}>
        <Route index element={<Home />} />
        <Route path="check-in" element={<CheckIn />} />
        <Route path="history" element={<History />} />
        <Route path="schemes" element={<Schemes />} />
        <Route path="documents" element={<Documents />} />
        <Route path="messages" element={<Messages />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
