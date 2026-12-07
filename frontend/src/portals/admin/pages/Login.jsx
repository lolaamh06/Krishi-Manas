import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useNavigate } from 'react-router';
import AuthShell from '../../../app/layouts/AuthShell.jsx';
import { useAuth } from '../../../shared/api/auth.jsx';
import { errorText } from '../../../shared/api/errors.js';
import { Button, Card, TextField } from '../../../shared/ui/index.js';

export default function Login() {
  const { t } = useTranslation();
  const auth = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (auth.status === 'in' && auth.user.role === 'admin')
    return <Navigate to={state?.from ?? '/admin'} replace />;

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const user = await auth.login(email.trim(), password);
      navigate(user.role === 'admin' ? (state?.from ?? '/admin') : `/${user.role}`, {
        replace: true,
      });
    } catch (failure) {
      setError(errorText(t, failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t('admin.login.title')} subtitle={t('admin.login.subtitle')}>
      {state?.expired ? (
        <p role="status" className="rounded-ctl bg-warn/15 p-3 text-body-sm text-warn-text">
          {t('auth.sessionExpired')}
        </p>
      ) : null}
      <Card>
        <form onSubmit={submit} className="flex flex-col gap-4 p-4" noValidate>
          <TextField
            label={t('auth.email')}
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextField
            label={t('auth.password')}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error ? (
            <p role="alert" className="text-body-sm font-medium text-crit-text">
              {error}
            </p>
          ) : null}
          <Button type="submit" size="lg" loading={busy} disabled={!email || !password}>
            {t('auth.signIn')}
          </Button>
        </form>
      </Card>
      <p className="text-body-sm text-muted">{t('admin.login.note')}</p>
    </AuthShell>
  );
}
