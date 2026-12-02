import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Card,
  RadioGroup,
  SampleBadge,
  Stepper,
  useToast,
} from '../../../shared/ui/index.js';

const STEPS = [1, 2, 3];

export default function CheckIn() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const last = step === STEPS.length - 1;

  const options = [
    { value: 'yes', label: t('farmer.checkIn.yes') },
    { value: 'no', label: t('farmer.checkIn.no') },
    { value: 'skip', label: t('farmer.checkIn.skip') },
  ];

  function next() {
    if (!last) {
      setStep(step + 1);
      return;
    }
    toast({
      title: t('farmer.checkIn.doneTitle'),
      description: t('farmer.checkIn.doneBody'),
      tone: 'ok',
    });
    setStep(0);
    setAnswers({});
  }

  return (
    <>
      <header>
        <h1 className="font-display text-h1 text-ink">{t('farmer.checkIn.title')}</h1>
        <p className="text-body text-muted">{t('farmer.checkIn.subtitle')}</p>
      </header>
      <Stepper
        label={t('farmer.checkIn.progress')}
        current={step}
        steps={STEPS.map((n) => ({ label: t('farmer.checkIn.step', { n }) }))}
      />
      <Card>
        <Card.Header
          title={t('farmer.checkIn.question', { n: step + 1 })}
          subtitle={t('farmer.checkIn.questionHint')}
          action={<SampleBadge />}
        />
        <Card.Body>
          <RadioGroup
            label={t('farmer.checkIn.question', { n: step + 1 })}
            options={options}
            value={answers[step]}
            onValueChange={(value) => setAnswers({ ...answers, [step]: value })}
          />
        </Card.Body>
        <Card.Footer className="flex justify-between gap-2">
          <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
            {t('common.back')}
          </Button>
          <Button disabled={!answers[step]} onClick={next}>
            {last ? t('farmer.checkIn.finish') : t('common.next')}
          </Button>
        </Card.Footer>
      </Card>
    </>
  );
}
