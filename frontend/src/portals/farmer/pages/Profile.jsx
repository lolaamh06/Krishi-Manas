import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useAuth } from '../../../shared/api/auth.jsx';
import { api } from '../../../shared/api/client.js';
import { errorText } from '../../../shared/api/errors.js';
import { useFarmerSelf } from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Button, Card, PinInput } from '../../../shared/ui/index.js';
import { LanguageSwitch, ThemeToggle } from '../../../shared/ui/menus.jsx';

export function ChangePinForm({ onDone, forced = false }) {
  const { t } = useTranslation();
  const auth = useAuth();
  const [currentPin, setCurrent] = useState('');
  const [newPin, setNew] = useState('');
  const change = useMutation({
    mutationFn: () => api.post('/api/auth/change-pin', { currentPin, newPin }),
    onSuccess: async () => {
      setCurrent('');
      setNew('');
      await auth.refresh();
      onDone?.();
    },
  });
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        change.mutate();
      }}
    >
      {forced ? (
        <p role="status" className="text-body text-ink">
          {t('farmer.profile.mustChange')}
        </p>
      ) : null}
      <PinInput label={t('farmer.profile.currentPin')} value={currentPin} onChange={setCurrent} />
      <PinInput label={t('farmer.profile.newPin')} value={newPin} onChange={setNew} />
      {change.isError ? (
        <p role="alert" className="text-body-sm font-medium text-crit-text">
          {errorText(t, change.error)}
        </p>
      ) : null}
      {change.isSuccess ? (
        <p role="status" className="text-body-sm text-ok-text">
          {t('farmer.profile.pinChanged')}
        </p>
      ) : null}
      <Button
        type="submit"
        loading={change.isPending}
        disabled={currentPin.length !== 6 || newPin.length !== 6}
      >
        {t('farmer.profile.changePin')}
      </Button>
    </form>
  );
}

export default function Profile() {
  const { t } = useTranslation();
  const auth = useAuth();
  const navigate = useNavigate();
  const self = useFarmerSelf();
  return (
    <>
      <header>
        <h1 className="font-display text-h1 text-ink">{t('farmer.profile.title')}</h1>
      </header>
      <QueryBoundary query={self}>
        {({ farmer }) => (
          <Card>
            <Card.Header title={farmer.name} subtitle={farmer.phone} />
            <Card.Body>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-body">
                <dt className="text-muted">{t('farmer.register.taluk')}</dt>
                <dd>{farmer.taluk}</dd>
                <dt className="text-muted">{t('farmer.register.village')}</dt>
                <dd>{farmer.village}</dd>
                <dt className="text-muted">{t('farmer.register.land')}</dt>
                <dd>{farmer.landAcres}</dd>
              </dl>
              {farmer.lat != null ? (
                <p className="mt-2 text-caption text-muted">{t('farmer.profile.locationApprox')}</p>
              ) : null}
            </Card.Body>
          </Card>
        )}
      </QueryBoundary>
      <Card>
        <Card.Header title={t('farmer.profile.preferences')} />
        <Card.Body className="flex items-center gap-2">
          <LanguageSwitch />
          <ThemeToggle />
        </Card.Body>
      </Card>
      <Card>
        <Card.Header title={t('farmer.profile.changePin')} />
        <Card.Body>
          <ChangePinForm />
        </Card.Body>
      </Card>
      <Card>
        <Card.Header title={t('farmer.profile.consentTitle')} />
        <Card.Body>
          <p className="text-body text-muted">{t('farmer.profile.consentSummary')}</p>
        </Card.Body>
      </Card>
      <Card>
        <Card.Header title={t('farmer.profile.about')} />
        <Card.Body>
          <p className="text-body text-muted">{t('farmer.profile.aboutBody')}</p>
        </Card.Body>
      </Card>
      <Button
        variant="secondary"
        onClick={async () => {
          await auth.logout();
          navigate('/farmer/login', { replace: true });
        }}
      >
        {t('auth.signOut')}
      </Button>
    </>
  );
}
