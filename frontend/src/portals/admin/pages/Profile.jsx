import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../../shared/api/auth.jsx';
import { api } from '../../../shared/api/client.js';
import { errorText } from '../../../shared/api/errors.js';
import { Button, Card, TextField } from '../../../shared/ui/index.js';
import { LanguageSwitch, ThemeToggle } from '../../../shared/ui/menus.jsx';
import { PageHeader } from '../components/AdminBits.jsx';

export default function Profile() {
  const { t } = useTranslation();
  const auth = useAuth();
  const navigate = useNavigate();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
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
      <PageHeader title={t('admin.profile.title')} subtitle={auth.user.name} />
      <Card className="col-span-12 md:col-span-6">
        <Card.Header title={t('mitra.profile.preferences')} />
        <Card.Body className="flex items-center gap-2">
          <LanguageSwitch />
          <ThemeToggle />
        </Card.Body>
      </Card>
      <Card className="col-span-12 md:col-span-6">
        <Card.Header title={t('limits.entryTitle')} subtitle={t('limits.entryBody')} />
        <Card.Body>
          <Link to="/about" className="text-accent-text underline">
            {t('limits.entryLink')}
          </Link>
        </Card.Body>
      </Card>
      <Card className="col-span-12 md:col-span-6">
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
      <div className="col-span-12">
        <Button
          variant="secondary"
          onClick={async () => {
            await auth.logout();
            navigate('/admin/login', { replace: true });
          }}
        >
          {t('auth.signOut')}
        </Button>
      </div>
    </>
  );
}
