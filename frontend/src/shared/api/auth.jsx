import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { api, onUnauthorized, setCsrfToken } from './client.js';

const AuthContext = createContext(null);

export const LOGIN_PATH = {
  farmer: '/farmer/login',
  mitra: '/mitra/login',
  admin: '/admin/login',
};

/** Holds the signed-in user. The server is the only source of truth: the cookie decides, never local state. */
export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState({ status: 'loading', user: null, expired: false });
  const { pathname } = useLocation();
  // The public landing page never needs a session, so it makes no request. Portals check once on entry.
  const inPortal = /^\/(farmer|mitra|admin)(\/|$)/.test(pathname);

  const clear = useCallback(
    (expired) => {
      setCsrfToken(null);
      queryClient.clear();
      setState({ status: 'out', user: null, expired });
    },
    [queryClient],
  );

  useEffect(() => {
    onUnauthorized(() => clear(true));
  }, [clear]);

  useEffect(() => {
    if (!inPortal) return undefined;
    let alive = true;
    api
      .get('/api/auth/me', { auth: false })
      .then((body) => alive && setState({ status: 'in', user: body.user, expired: false }))
      .catch(() => alive && setState({ status: 'out', user: null, expired: false }));
    return () => {
      alive = false;
    };
  }, [inPortal]);

  const login = useCallback(async (identifier, secret) => {
    const body = await api.post('/api/auth/login', { identifier, secret }, { auth: false });
    setCsrfToken(body.csrfToken);
    setState({ status: 'in', user: body.user, expired: false });
    return body.user;
  }, []);

  const adopt = useCallback((body) => {
    if (body.csrfToken) setCsrfToken(body.csrfToken);
    setState({ status: 'in', user: body.user, expired: false });
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/api/auth/logout', {}, { auth: false });
    } finally {
      clear(false);
    }
  }, [clear]);

  const refresh = useCallback(async () => {
    const body = await api.get('/api/auth/me');
    setState({ status: 'in', user: body.user, expired: false });
  }, []);

  const value = useMemo(
    () => ({ ...state, login, logout, adopt, refresh }),
    [state, login, logout, adopt, refresh],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

/**
 * Guards a portal. Signed out: go to that portal's login and come back afterwards.
 * Signed in with the wrong role: go to the right portal. `children` is a function so the loading state is explicit.
 */
export function RequireRole({ role, loading, children }) {
  const auth = useAuth();
  const location = useLocation();
  if (auth.status === 'loading') return loading;
  if (auth.status === 'out') {
    return (
      <Navigate
        to={LOGIN_PATH[role]}
        replace
        state={{ from: location.pathname, expired: auth.expired }}
      />
    );
  }
  if (auth.user.role !== role) {
    return <Navigate to={`/${auth.user.role}`} replace />;
  }
  return children;
}
