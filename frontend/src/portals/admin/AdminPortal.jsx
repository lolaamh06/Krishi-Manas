import { Route, Routes } from 'react-router';
import AdminLayout from '../../app/layouts/AdminLayout.jsx';
import NotFound from '../../app/NotFound.jsx';
import Analytics from './pages/Analytics.jsx';
import Command from './pages/Command.jsx';

/** Admin portal bundle: loaded only when an /admin route is opened. */
export default function AdminPortal() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<Command />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
