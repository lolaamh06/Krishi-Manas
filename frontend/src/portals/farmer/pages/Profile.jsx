import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Avatar,
  Button,
  Card,
  PinInput,
  SampleBadge,
  Select,
  Switch,
  useToast,
} from '../../../shared/ui/index.js';

export default function Profile() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [taluk, setTaluk] = useState('1');
  const [reminders, setReminders] = useState(true);
  const [pin, setPin] = useState('');

  const taluks = [1, 2, 3].map((n) => ({ value: String(n), label: t('sample.taluk', { n }) }));

  return (
    <>
      <header className="flex items-center gap-3">
        <Avatar label={t('sample.person')} size="lg" />
        <div>
          <h1 className="font-display text-h1 text-ink">{t('farmer.profile.title')}</h1>
          <p className="text-body text-muted">{t('sample.person')}</p>
        </div>
      </header>
      <Card>
        <Card.Header title={t('farmer.profile.settings')} action={<SampleBadge />} />
        <Card.Body className="flex flex-col gap-4">
          <Select
            label={t('farmer.profile.taluk')}
            options={taluks}
            value={taluk}
            onValueChange={setTaluk}
          />
          <Switch
            label={t('farmer.profile.reminders')}
            checked={reminders}
            onCheckedChange={setReminders}
          />
          <PinInput label={t('farmer.profile.newPin')} value={pin} onChange={setPin} />
        </Card.Body>
        <Card.Footer>
          <Button
            disabled={pin.length < 6}
            onClick={() => {
              toast({
                title: t('farmer.profile.savedTitle'),
                description: t('farmer.profile.savedBody'),
                tone: 'info',
              });
              setPin('');
            }}
          >
            {t('common.save')}
          </Button>
        </Card.Footer>
      </Card>
    </>
  );
}
