import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Route, Routes } from 'react-router';
import { AuthProvider } from '../shared/api/auth.jsx';
import { ThemeProvider } from '../shared/lib/theme.jsx';
import { ToastProvider } from '../shared/ui/Toast.jsx';
import ErrorBoundary from './ErrorBoundary.jsx';
import NotFound from './NotFound.jsx';
import OfflineBanner from './OfflineBanner.jsx';

const LandingPortal = lazy(() => import('../portals/landing/LandingPortal.jsx'));
const FarmerPortal = lazy(() => import('../portals/farmer/FarmerPortal.jsx'));
const MitraPortal = lazy(() => import('../portals/mitra/MitraPortal.jsx'));
const AdminPortal = lazy(() => import('../portals/admin/AdminPortal.jsx'));

// Development only. Stripped from production builds because import.meta.env.DEV is false there.
const DesignLab = import.meta.env.DEV ? lazy(() => import('./design/DesignLab.jsx')) : null;

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false } },
});

function Loading() {
  const { t } = useTranslation();
  return (
    <p role="status" className="p-8 text-center text-body text-muted">
      {t('common.loading')}
    </p>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <ThemeProvider>
              <ToastProvider>
                <OfflineBanner />
                <Suspense fallback={<Loading />}>
                  <Routes>
                    <Route path="/" element={<LandingPortal />} />
                    <Route path="/farmer/*" element={<FarmerPortal />} />
                    <Route path="/mitra/*" element={<MitraPortal />} />
                    <Route path="/admin/*" element={<AdminPortal />} />
                    {DesignLab ? <Route path="/design" element={<DesignLab />} /> : null}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </ToastProvider>
            </ThemeProvider>
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
