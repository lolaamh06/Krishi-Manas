import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import AuthShell from '../../../app/layouts/AuthShell.jsx';
import { useAuth } from '../../../shared/api/auth.jsx';
import { errorText } from '../../../shared/api/errors.js';
import { Button, Card, PinInput, TextField } from '../../../shared/ui/index.js';

export default function Login() {
  const { t } = useTranslation();
  const auth = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (auth.status === 'in' && auth.user.role === 'farmer') {
    return <Navigate to={state?.from ?? '/farmer'} replace />;
  }

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const user = await auth.login(phone, pin);
      navigate(user.role === 'farmer' ? (state?.from ?? '/farmer') : `/${user.role}`, {
        replace: true,
      });
    } catch (failure) {
      setError(errorText(t, failure));
      setPin('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t('farmer.login.title')} subtitle={t('farmer.login.subtitle')}>
      {state?.expired ? (
        <p role="status" className="rounded-ctl bg-warn/15 p-3 text-body-sm text-warn-text">
          {t('auth.sessionExpired')}
        </p>
      ) : null}
      <Card>
        <form onSubmit={submit} className="flex flex-col gap-4 p-4" noValidate>
          <TextField
            label={t('auth.phone')}
            inputMode="numeric"
            autoComplete="tel"
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
          />
          <PinInput label={t('auth.pin')} value={pin} onChange={setPin} disabled={busy} />
          {error ? (
            <p role="alert" className="text-body-sm font-medium text-crit-text">
              {error}
            </p>
          ) : null}
          <Button
            type="submit"
            size="lg"
            loading={busy}
            disabled={phone.length !== 10 || pin.length !== 6}
          >
            {t('auth.signIn')}
          </Button>
        </form>
      </Card>
      <p className="text-body-sm text-muted">{t('farmer.login.forgot')}</p>
      <p className="text-body">
        {t('farmer.login.noAccount')}{' '}
        <Link to="/farmer/register" className="font-semibold text-accent-text underline">
          {t('farmer.login.register')}
        </Link>
      </p>
    </AuthShell>
  );
}
