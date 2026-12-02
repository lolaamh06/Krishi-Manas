import { Route, Routes } from 'react-router';
import MitraLayout from '../../app/layouts/MitraLayout.jsx';
import NotFound from '../../app/NotFound.jsx';
import Cases from './pages/Cases.jsx';
import Dashboard from './pages/Dashboard.jsx';

/** Mitra portal bundle: loaded only when a /mitra route is opened. */
export default function MitraPortal() {
  return (
    <Routes>
      <Route element={<MitraLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="cases" element={<Cases />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
