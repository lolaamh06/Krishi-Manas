import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CountdownRing } from '../../../shared/charts/index.js';
import {
  Button,
  Card,
  Dialog,
  SampleBadge,
  Stepper,
  TextArea,
  Timeline,
  useToast,
} from '../../../shared/ui/index.js';

const STATES = ['open', 'acknowledged', 'contacted', 'visited', 'resolved'];

export default function Cases() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');

  const events = STATES.slice(0, 3).map((state, index) => ({
    id: state,
    title: t(`mitra.cases.state.${state}`),
    time: `0${index + 9}:${index * 12 + 10}`,
    tone: index === 2 ? 'ok' : 'neutral',
  }));

  return (
    <>
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-h1 text-ink">{t('mitra.cases.title')}</h1>
        <SampleBadge />
      </header>
      <Card>
        <Card.Header
          title={t('mitra.cases.progressTitle')}
          subtitle={t('mitra.cases.progressSubtitle')}
          action={<SampleBadge />}
        />
        <Card.Body>
          <Stepper
            label={t('mitra.cases.progressTitle')}
            current={2}
            steps={STATES.map((state) => ({ label: t(`mitra.cases.state.${state}`) }))}
          />
        </Card.Body>
      </Card>
      <div className="grid gap-6 md:grid-cols-2">
        <CountdownRing
          remainingSeconds={540}
          totalSeconds={900}
          title={t('mitra.cases.countdownTitle')}
          subtitle={t('mitra.cases.countdownSubtitle')}
          caption={t('mitra.cases.countdownCaption')}
          action={<SampleBadge />}
        />
        <Card>
          <Card.Header title={t('mitra.cases.timelineTitle')} action={<SampleBadge />} />
          <Card.Body>
            <Timeline items={events} label={t('mitra.cases.timelineTitle')} />
          </Card.Body>
          <Card.Footer>
            <Dialog
              open={open}
              onOpenChange={setOpen}
              trigger={<Button variant="secondary">{t('mitra.cases.addNote')}</Button>}
              title={t('mitra.cases.addNote')}
              description={t('mitra.cases.noteHint')}
              footer={
                <>
                  <Button variant="ghost" onClick={() => setOpen(false)}>
                    {t('common.cancel')}
                  </Button>
                  <Button
                    disabled={!note.trim()}
                    onClick={() => {
                      setOpen(false);
                      setNote('');
                      toast({ title: t('mitra.cases.noteSaved'), tone: 'ok' });
                    }}
                  >
                    {t('common.save')}
                  </Button>
                </>
              }
            >
              <TextArea
                label={t('mitra.cases.noteLabel')}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </Dialog>
          </Card.Footer>
        </Card>
      </div>
    </>
  );
}
