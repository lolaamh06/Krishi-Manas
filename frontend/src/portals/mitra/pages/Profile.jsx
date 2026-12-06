import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useAuth } from '../../../shared/api/auth.jsx';
import { api } from '../../../shared/api/client.js';
import { errorText } from '../../../shared/api/errors.js';
import { useMitraSelf } from '../../../shared/api/hooks.js';
import { keys } from '../../../shared/api/keys.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Button, Card, Switch, TextField } from '../../../shared/ui/index.js';
import { LanguageSwitch, ThemeToggle } from '../../../shared/ui/menus.jsx';

export default function Profile() {
  const { t } = useTranslation();
  const auth = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const self = useMitraSelf();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const duty = useMutation({
    mutationFn: (onDuty) => api.patch('/api/mitras/me', { onDuty }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.mitra.self }),
  });
  const change = useMutation({
    mutationFn: () =>
      api.post('/api/auth/change-password', { currentPassword: current, newPassword: next }),
    onSuccess: () => {
      setCurrent('');
      setNext('');
    },
  });
  return (
    <>
      <header>
        <h1 className="font-display text-h1 text-ink">{t('mitra.profile.title')}</h1>
      </header>
      <QueryBoundary query={self}>
        {({ mitra }) => (
          <Card>
            <Card.Header title={mitra.name} subtitle={mitra.taluk} />
            <Card.Body className="flex flex-col gap-3">
              <p className="text-body text-muted">
                {t('mitra.profile.capacity', {
                  farmers: mitra.farmers ?? 0,
                  capacity: mitra.capacity,
                })}
              </p>
              <Switch
                label={t('mitra.dashboard.onDuty')}
                checked={Boolean(mitra.onDuty)}
                disabled={duty.isPending}
                onCheckedChange={(v) => duty.mutate(v)}
              />
              {duty.isError ? (
                <p role="alert" className="text-body-sm text-crit-text">
                  {errorText(t, duty.error)}
                </p>
              ) : null}
            </Card.Body>
          </Card>
        )}
      </QueryBoundary>
      <Card>
        <Card.Header title={t('mitra.profile.preferences')} />
        <Card.Body className="flex items-center gap-2">
          <LanguageSwitch />
          <ThemeToggle />
        </Card.Body>
      </Card>
      <Card>
        <Card.Header
          title={t('mitra.profile.changePassword')}
          subtitle={t('mitra.register.passwordHint')}
        />
        <Card.Body>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              change.mutate();
            }}
          >
            <TextField
              label={t('mitra.profile.currentPassword')}
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
            <TextField
              label={t('mitra.profile.newPassword')}
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
            />
            {change.isError ? (
              <p role="alert" className="text-body-sm font-medium text-crit-text">
                {errorText(t, change.error)}
              </p>
            ) : null}
            {change.isSuccess ? (
              <p role="status" className="text-body-sm text-ok-text">
                {t('mitra.profile.changed')}
              </p>
            ) : null}
            <Button
              type="submit"
              loading={change.isPending}
              disabled={!current || next.length < 10}
            >
              {t('mitra.profile.changePassword')}
            </Button>
          </form>
        </Card.Body>
      </Card>
      <Button
        variant="secondary"
        onClick={async () => {
          await auth.logout();
          navigate('/mitra/login', { replace: true });
        }}
      >
        {t('auth.signOut')}
      </Button>
    </>
  );
}
