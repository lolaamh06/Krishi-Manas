import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { api } from '../../../shared/api/client.js';
import { errorText } from '../../../shared/api/errors.js';
import { useMitraFarmer } from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { AreaTrendChart, HorizontalBars } from '../../../shared/charts/index.js';
import { Button, Card, Select, TextArea, TextField, ZoneChip } from '../../../shared/ui/index.js';

const FIELDS = {
  loanOverdue: ['none', 'd1_30', 'd31_90', 'd90_plus'],
  harvest: ['good', 'partial', 'failed'],
  market: ['active', 'low', 'inactive'],
};

function VerifyForm({ farmerId, t }) {
  const queryClient = useQueryClient();
  const [field, setField] = useState('loanOverdue');
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');
  const verify = useMutation({
    mutationFn: () =>
      api.post(`/api/mitras/me/farmers/${farmerId}/verify`, {
        facts: { [field]: field === 'landAcres' ? Number(value) : value },
        note,
      }),
    onSuccess: () => {
      setValue('');
      setNote('');
      queryClient.invalidateQueries({ queryKey: ['mitra'] });
    },
  });
  const options =
    field === 'landAcres'
      ? null
      : FIELDS[field].map((v) => ({ value: v, label: t(`checkin.o.${v}`) }));
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        verify.mutate();
      }}
    >
      <Select
        label={t('mitra.farmer.verifyField')}
        value={field}
        onValueChange={(f) => {
          setField(f);
          setValue('');
        }}
        options={[...Object.keys(FIELDS), 'landAcres'].map((f) => ({
          value: f,
          label: t(`checkin.q.${f}`),
        }))}
      />
      {options ? (
        <Select
          label={t('mitra.farmer.verifyValue')}
          value={value || undefined}
          onValueChange={setValue}
          options={options}
        />
      ) : (
        <TextField
          label={t('mitra.farmer.verifyValue')}
          inputMode="decimal"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ''))}
        />
      )}
      <TextArea
        label={t('mitra.farmer.verifyNote')}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      {verify.isError ? (
        <p role="alert" className="text-body-sm font-medium text-crit-text">
          {errorText(t, verify.error)}
        </p>
      ) : null}
      {verify.isSuccess ? (
        <p role="status" className="text-body-sm text-ok-text">
          {verify.data.recomputed
            ? t('mitra.farmer.recomputed', { score: verify.data.score })
            : t('mitra.farmer.saved')}
        </p>
      ) : null}
      <Button type="submit" loading={verify.isPending} disabled={!value || !note.trim()}>
        {t('mitra.farmer.verify')}
      </Button>
    </form>
  );
}

export default function FarmerDetail() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const query = useMitraFarmer(id);
  const date = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' });
  return (
    <QueryBoundary query={query}>
      {({ farmer: f }) => {
        const checkins = f.scores.filter((s) => s.source === 'checkin').reverse();
        const latest = f.latestScore;
        return (
          <>
            <header>
              <Link to="/mitra/farmers" className="text-body-sm text-accent-text underline">
                {t('mitra.farmer.back')}
              </Link>
              <h1 className="font-display text-h1 text-ink">{f.name}</h1>
              <p className="text-body text-muted">
                {f.village}, {f.taluk} · {f.landAcres} {t('mitra.farmer.acres')}
              </p>
              <a href={`tel:${f.phone}`} className="font-semibold text-accent-text underline">
                {f.phone}
              </a>
            </header>
            <div className="grid gap-6 lg:grid-cols-2">
              <AreaTrendChart
                title={t('mitra.farmer.historyTitle')}
                subtitle={t('mitra.farmer.historySubtitle')}
                seriesLabel={t('farmer.history.series')}
                data={checkins.map((s) => ({
                  label: date.format(new Date(s.createdAt)),
                  value: s.final,
                }))}
              />
              {latest ? (
                <HorizontalBars
                  title={t('mitra.farmer.pillarTitle')}
                  subtitle={t('mitra.internalLabel')}
                  data={[
                    ['F', 'pillar.F'],
                    ['P', 'pillar.P'],
                    ['M', 'pillar.M'],
                    ['W', 'pillar.W'],
                  ].map(([k, label]) => ({
                    label: t(label),
                    value: Math.round((latest.pillars[k] ?? 0) * 100),
                  }))}
                />
              ) : null}
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <Card.Header
                  title={t('mitra.farmer.latest')}
                  action={latest ? <ZoneChip zone={latest.zone} /> : null}
                />
                <Card.Body>
                  {latest ? (
                    <ul className="list-disc ps-5 text-body text-ink">
                      {latest.reasons.map((r) => (
                        <li key={r.code}>{t(`reason.${r.code}`, { defaultValue: r.code })}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-body text-muted">{t('mitra.farmer.noScore')}</p>
                  )}
                  {f.discrepancies.length ? (
                    <p className="mt-3 text-body-sm text-warn-text">
                      {t('mitra.farmer.discrepancyCount', { count: f.discrepancies.length })}
                    </p>
                  ) : null}
                </Card.Body>
              </Card>
              <Card>
                <Card.Header
                  title={t('mitra.farmer.verifyTitle')}
                  subtitle={t('mitra.farmer.verifySubtitle')}
                />
                <Card.Body>
                  <VerifyForm farmerId={f.id} t={t} />
                </Card.Body>
              </Card>
            </div>
          </>
        );
      }}
    </QueryBoundary>
  );
}
