import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { postScoreDemo } from '../../../shared/api/publicScore.js';
import { Reveal } from '../../../shared/motion/index.js';
import { Lazy3D } from '../../../shared/three/Lazy3D.jsx';
import { uniformLayout } from '../../../shared/three/zones.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Card } from '../../../shared/ui/Card.jsx';
import { Select, TextField } from '../../../shared/ui/fields.jsx';
import { SegmentedControl } from '../../../shared/ui/SegmentedControl.jsx';
import { Skeleton } from '../../../shared/ui/Skeleton.jsx';
import { ErrorState, OfflineState } from '../../../shared/ui/states.jsx';
import { ZoneChip } from '../../../shared/ui/ZoneChip.jsx';
import { ScoreGauge } from '../diagrams/ScoreGauge.jsx';
import { Section } from './Section.jsx';

const OPTIONS = {
  loanOverdue: ['none', 'd1_30', 'd31_90', 'd90_plus'],
  harvest: ['good', 'partial', 'failed'],
  market: ['active', 'low', 'inactive'],
  weather: ['none', 'flood', 'drought'],
};
const OPTION_GROUP = {
  loanOverdue: 'loan',
  harvest: 'harvest',
  market: 'market',
  weather: 'weather',
};
const INITIAL = {
  loanOverdue: 'none',
  harvest: 'good',
  market: 'active',
  weather: 'none',
  land: '3',
};

const parseLand = (text) => {
  const value = Number(text);
  return text.trim() !== '' && Number.isFinite(value) && value >= 0 && value <= 1000 ? value : null;
};

function Choice({ field, label, values, onChange }) {
  const { t } = useTranslation();
  const options = OPTIONS[field].map((value) => ({
    value,
    label: t(`landing.calculator.opt.${OPTION_GROUP[field]}.${value}`),
  }));
  return (
    <div className="flex flex-col gap-1">
      <span aria-hidden="true" className="text-body-sm font-medium text-ink">
        {label}
      </span>
      <SegmentedControl
        label={label}
        options={options}
        value={values[field]}
        onValueChange={(value) => onChange(field, value)}
        className="w-full [&>button]:flex-1"
      />
    </div>
  );
}

function ResultSkeleton() {
  const { t } = useTranslation();
  return (
    <div aria-busy="true" className="flex flex-col items-center gap-4 py-2">
      <Skeleton className="h-[124px] w-[220px] rounded-t-full" />
      <Skeleton className="h-8 w-28 rounded-pill" />
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-4 w-40" />
      <span role="status" className="sr-only">
        {t('landing.calculator.loading')}
      </span>
    </div>
  );
}

function Reasons({ reasons }) {
  const { t, i18n } = useTranslation();
  const known = reasons.filter((reason) => i18n.exists(`reason.${reason.code}`));
  return (
    <div className="w-full">
      <h4 className="font-display text-h3 text-ink">{t('landing.calculator.reasonsTitle')}</h4>
      {known.length ? (
        <ol className="mt-2 flex flex-col gap-2">
          {known.map((reason) => (
            <li
              key={reason.code}
              className="flex items-baseline justify-between gap-3 rounded-ctl bg-ink/5 px-3 py-2 text-body-sm"
            >
              <span className="text-ink">{t(`reason.${reason.code}`)}</span>
              <span className="shrink-0 font-mono text-caption text-muted">
                {t('landing.calculator.pointsValue', { value: Math.round(reason.contribution) })}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-body-sm text-muted">{t('landing.calculator.noReasons')}</p>
      )}
    </div>
  );
}

function Result({ mutation, submit }) {
  const { t } = useTranslation();
  if (mutation.isPending) return <ResultSkeleton />;
  if (mutation.isError) {
    const kind = mutation.error?.kind;
    if (kind === 'offline') return <OfflineState onRetry={submit} />;
    return (
      <ErrorState
        body={
          kind === 'rate_limited'
            ? t('landing.calculator.rateLimited')
            : t('landing.calculator.error')
        }
        onRetry={kind === 'rate_limited' ? undefined : submit}
      />
    );
  }
  if (mutation.data) {
    const { final, zone, reasons } = mutation.data;
    return (
      <div className="flex flex-col items-center gap-4">
        <span className="sr-only">
          {t('landing.calculator.resultAria', { value: final, zone: t(`zone.${zone}`) })}
        </span>
        <ScoreGauge value={final} zone={zone} />
        <ZoneChip zone={zone} />
        <p className="text-center text-body-sm text-muted">{t('landing.calculator.partial')}</p>
        <Reasons reasons={reasons} />
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-4 py-2">
      <ScoreGauge />
      <p className="max-w-xs text-center text-body-sm text-muted">{t('landing.calculator.idle')}</p>
    </div>
  );
}

/**
 * The score calculator. Every result comes from POST /api/public/score-demo; nothing is computed here
 * and nothing is stored. The second 3D accent sits above the result and takes the colour of the zone.
 */
export function Calculator() {
  const { t } = useTranslation();
  const [values, setValues] = useState(INITIAL);
  const [landError, setLandError] = useState(false);
  const mutation = useMutation({ mutationFn: postScoreDemo });
  const set = (field, value) => setValues((current) => ({ ...current, [field]: value }));

  const submit = () => {
    const landAcres = parseLand(values.land);
    setLandError(landAcres === null);
    if (landAcres === null) return;
    mutation.mutate({
      loanOverdue: values.loanOverdue,
      harvest: values.harvest,
      landAcres,
      market: values.market,
      weather: values.weather,
    });
  };

  const zone = mutation.data?.zone ?? 'none';
  const loanOptions = OPTIONS.loanOverdue.map((value) => ({
    value,
    label: t(`landing.calculator.opt.loan.${value}`),
  }));

  return (
    <Section
      id="score"
      eyebrow={t('landing.calculator.eyebrow')}
      title={t('landing.calculator.title')}
      lead={t('landing.calculator.lead')}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Reveal>
          <Card className="p-4 md:p-6">
            <form
              aria-label={t('landing.calculator.form')}
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
              className="flex flex-col gap-4"
            >
              <Select
                label={t('landing.calculator.loan')}
                options={loanOptions}
                value={values.loanOverdue}
                onValueChange={(value) => set('loanOverdue', value)}
              />
              <Choice
                field="harvest"
                label={t('landing.calculator.harvest')}
                values={values}
                onChange={set}
              />
              <TextField
                label={t('landing.calculator.land')}
                hint={t('landing.calculator.landHint')}
                error={landError ? t('landing.calculator.landError') : undefined}
                type="text"
                inputMode="decimal"
                value={values.land}
                onChange={(event) => set('land', event.target.value)}
              />
              <Choice
                field="market"
                label={t('landing.calculator.market')}
                values={values}
                onChange={set}
              />
              <Choice
                field="weather"
                label={t('landing.calculator.weather')}
                values={values}
                onChange={set}
              />
              <Button type="submit" size="lg" loading={mutation.isPending}>
                {t('landing.calculator.submit')}
              </Button>
              <p className="text-caption text-muted">{t('landing.calculator.noData')}</p>
            </form>
          </Card>
        </Reveal>
        <Reveal index={1}>
          <Card className="flex h-full flex-col gap-4 p-4 md:p-6">
            <h3 className="font-display text-h3 text-ink">{t('landing.calculator.resultTitle')}</h3>
            <figure className="flex flex-col items-center gap-1">
              <Lazy3D layout={uniformLayout(zone)} whenVisible className="h-32 w-full max-w-xs" />
              <figcaption className="text-center text-caption text-muted">
                {t('landing.calculator.art')}
              </figcaption>
            </figure>
            <div aria-live="polite" className="flex flex-1 flex-col items-center justify-center">
              <Result mutation={mutation} submit={submit} />
            </div>
          </Card>
        </Reveal>
      </div>
    </Section>
  );
}
