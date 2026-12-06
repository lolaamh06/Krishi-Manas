import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import AuthShell from '../../../app/layouts/AuthShell.jsx';
import { api } from '../../../shared/api/client.js';
import { errorText } from '../../../shared/api/errors.js';
import { useTaluks } from '../../../shared/api/hooks.js';
import { Button, Card, Select, TextField } from '../../../shared/ui/index.js';

export default function Register() {
  const { t } = useTranslation();
  const taluks = useTaluks();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', talukId: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const options = (taluks.data?.taluks ?? []).map((x) => ({ value: String(x.id), label: x.name }));
  const valid =
    form.name.trim().length >= 2 &&
    /\S+@\S+\.\S+/.test(form.email) &&
    form.password.length >= 10 &&
    form.talukId;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post(
        '/api/auth/register/mitra',
        {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          talukId: Number(form.talukId),
          ...(form.phone ? { phone: form.phone } : {}),
        },
        { auth: false },
      );
      setDone(true);
    } catch (failure) {
      setError(errorText(t, failure));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <AuthShell title={t('mitra.pending.title')}>
        <Card edge="accent">
          <Card.Body>
            <p role="status" className="text-body text-ink">
              {t('mitra.pending.body')}
            </p>
          </Card.Body>
        </Card>
        <Link to="/mitra/login" className="font-semibold text-accent-text underline">
          {t('mitra.register.toLogin')}
        </Link>
      </AuthShell>
    );
  }
  return (
    <AuthShell title={t('mitra.register.title')} subtitle={t('mitra.register.subtitle')}>
      <Card>
        <form onSubmit={submit} className="flex flex-col gap-4 p-4" noValidate>
          <TextField
            label={t('auth.name')}
            value={form.name}
            onChange={(e) => set({ name: e.target.value })}
          />
          <TextField
            label={t('auth.email')}
            type="email"
            autoComplete="username"
            value={form.email}
            onChange={(e) => set({ email: e.target.value })}
          />
          <TextField
            label={t('auth.password')}
            hint={t('mitra.register.passwordHint')}
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => set({ password: e.target.value })}
          />
          <TextField
            label={t('mitra.register.phone')}
            inputMode="numeric"
            maxLength={10}
            value={form.phone}
            onChange={(e) => set({ phone: e.target.value.replace(/\D/g, '') })}
          />
          <Select
            label={t('farmer.register.taluk')}
            options={options}
            value={form.talukId || undefined}
            onValueChange={(talukId) => set({ talukId })}
            placeholder={t('farmer.register.talukPlaceholder')}
          />
          {error ? (
            <p role="alert" className="text-body-sm font-medium text-crit-text">
              {error}
            </p>
          ) : null}
          <Button type="submit" size="lg" loading={busy} disabled={!valid}>
            {t('mitra.register.submit')}
          </Button>
        </form>
      </Card>
      <Link to="/mitra/login" className="font-semibold text-accent-text underline">
        {t('mitra.register.toLogin')}
      </Link>
    </AuthShell>
  );
}
