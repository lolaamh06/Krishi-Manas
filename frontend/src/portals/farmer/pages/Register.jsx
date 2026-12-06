import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import AuthShell from '../../../app/layouts/AuthShell.jsx';
import { api } from '../../../shared/api/client.js';
import { useAuth } from '../../../shared/api/auth.jsx';
import { errorText } from '../../../shared/api/errors.js';
import { useTaluks } from '../../../shared/api/hooks.js';
import {
  Button,
  Card,
  Checkbox,
  PinInput,
  Select,
  Stepper,
  TextField,
} from '../../../shared/ui/index.js';

const STEPS = ['details', 'place', 'consent', 'review'];
const round2 = (n) => Math.round(n * 100) / 100;

export default function Register() {
  const { t, i18n } = useTranslation();
  const auth = useAuth();
  const navigate = useNavigate();
  const taluks = useTaluks();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    pin: '',
    talukId: '',
    village: '',
    landAcres: '',
    location: null,
    consentDataUse: false,
    consentMitraContact: false,
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const valid = [
    form.name.trim().length >= 2 && form.phone.length === 10 && form.pin.length === 6,
    form.talukId !== '' && form.village.trim() !== '' && Number(form.landAcres) >= 0.1,
    form.consentDataUse && form.consentMitraContact,
    true,
  ][step];

  function locate() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        set({ location: { lat: round2(p.coords.latitude), lng: round2(p.coords.longitude) } });
        setLocating(false);
      },
      () => setLocating(false),
    );
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const body = await api.post(
        '/api/auth/register/farmer',
        {
          name: form.name.trim(),
          phone: form.phone,
          pin: form.pin,
          talukId: Number(form.talukId),
          village: form.village.trim(),
          landAcres: Number(form.landAcres),
          preferredLang: i18n.language === 'hi' ? 'hi' : 'en',
          consentDataUse: true,
          consentMitraContact: true,
          ...(form.location ? { location: form.location } : {}),
        },
        { auth: false },
      );
      auth.adopt(body);
      navigate('/farmer/check-in', { replace: true });
    } catch (failure) {
      setError(errorText(t, failure));
    } finally {
      setBusy(false);
    }
  }

  const talukOptions = (taluks.data?.taluks ?? []).map((x) => ({
    value: String(x.id),
    label: x.name,
  }));
  const talukName = talukOptions.find((x) => x.value === String(form.talukId))?.label;

  return (
    <AuthShell title={t('farmer.register.title')} subtitle={t('farmer.register.subtitle')}>
      <Stepper
        label={t('farmer.register.progress')}
        current={step}
        steps={STEPS.map((s) => ({ label: t(`farmer.register.step.${s}`) }))}
      />
      <Card>
        <div className="flex flex-col gap-4 p-4">
          {step === 0 ? (
            <>
              <TextField
                label={t('auth.name')}
                autoComplete="name"
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
              />
              <TextField
                label={t('auth.phone')}
                hint={t('farmer.register.phoneHint')}
                inputMode="numeric"
                autoComplete="tel"
                maxLength={10}
                value={form.phone}
                onChange={(e) => set({ phone: e.target.value.replace(/\D/g, '') })}
              />
              <PinInput
                label={t('farmer.register.choosePin')}
                value={form.pin}
                onChange={(pin) => set({ pin })}
              />
              <p className="text-caption text-muted">{t('farmer.register.pinHint')}</p>
            </>
          ) : null}
          {step === 1 ? (
            <>
              <Select
                label={t('farmer.register.taluk')}
                options={talukOptions}
                value={form.talukId ? String(form.talukId) : undefined}
                onValueChange={(talukId) => set({ talukId })}
                placeholder={t('farmer.register.talukPlaceholder')}
              />
              <TextField
                label={t('farmer.register.village')}
                value={form.village}
                onChange={(e) => set({ village: e.target.value })}
              />
              <TextField
                label={t('farmer.register.land')}
                hint={t('farmer.register.landHint')}
                inputMode="decimal"
                value={form.landAcres}
                onChange={(e) => set({ landAcres: e.target.value.replace(/[^\d.]/g, '') })}
              />
              <div className="rounded-ctl border border-line p-3">
                <p className="text-body-sm text-muted">{t('farmer.register.locationHint')}</p>
                {form.location ? (
                  <p className="mt-2 text-body-sm text-ink">
                    {t('farmer.register.locationSet', form.location)}{' '}
                    <button
                      type="button"
                      className="text-accent-text underline"
                      onClick={() => set({ location: null })}
                    >
                      {t('farmer.register.locationClear')}
                    </button>
                  </p>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-2"
                    loading={locating}
                    onClick={locate}
                  >
                    {t('farmer.register.locationUse')}
                  </Button>
                )}
              </div>
            </>
          ) : null}
          {step === 2 ? (
            <>
              <p className="text-body text-ink">{t('farmer.register.consentIntro')}</p>
              <Checkbox
                label={t('farmer.register.consentData')}
                checked={form.consentDataUse}
                onCheckedChange={(v) => set({ consentDataUse: v === true })}
              />
              <Checkbox
                label={t('farmer.register.consentMitra')}
                checked={form.consentMitraContact}
                onCheckedChange={(v) => set({ consentMitraContact: v === true })}
              />
              <p className="text-caption text-muted">{t('farmer.register.consentNote')}</p>
            </>
          ) : null}
          {step === 3 ? (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body">
              {[
                [t('auth.name'), form.name],
                [t('auth.phone'), form.phone],
                [t('farmer.register.taluk'), talukName],
                [t('farmer.register.village'), form.village],
                [t('farmer.register.land'), form.landAcres],
              ].map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {error ? (
            <p role="alert" className="text-body-sm font-medium text-crit-text">
              {error}
            </p>
          ) : null}
          <div className="flex gap-2">
            {step > 0 ? (
              <Button variant="secondary" onClick={() => setStep(step - 1)} disabled={busy}>
                {t('common.back')}
              </Button>
            ) : null}
            {step < STEPS.length - 1 ? (
              <Button className="flex-1" disabled={!valid} onClick={() => setStep(step + 1)}>
                {t('common.next')}
              </Button>
            ) : (
              <Button className="flex-1" loading={busy} onClick={submit}>
                {t('farmer.register.submit')}
              </Button>
            )}
          </div>
        </div>
      </Card>
      <p className="text-body">
        <Link to="/farmer/login" className="font-semibold text-accent-text underline">
          {t('farmer.register.haveAccount')}
        </Link>
      </p>
    </AuthShell>
  );
}
