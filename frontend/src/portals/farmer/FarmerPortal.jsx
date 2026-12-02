import { Route, Routes } from 'react-router';
import FarmerLayout from '../../app/layouts/FarmerLayout.jsx';
import NotFound from '../../app/NotFound.jsx';
import CheckIn from './pages/CheckIn.jsx';
import History from './pages/History.jsx';
import Home from './pages/Home.jsx';
import Profile from './pages/Profile.jsx';

/** Farmer portal bundle: loaded only when a /farmer route is opened. */
export default function FarmerPortal() {
  return (
    <Routes>
      <Route element={<FarmerLayout />}>
        <Route index element={<Home />} />
        <Route path="check-in" element={<CheckIn />} />
        <Route path="history" element={<History />} />
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
