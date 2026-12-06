import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { errorText } from '../../../shared/api/errors.js';
import { useCheckinQuestions, useSubmitCheckin } from '../../../shared/api/hooks.js';
import { RadialGauge } from '../../../shared/charts/index.js';
import { Button, Card, RadioGroup, TextField, ZoneChip } from '../../../shared/ui/index.js';
import Helpline from '../components/Helpline.jsx';
import ReadAloud from '../components/ReadAloud.jsx';

const SKIPPED = null;

function QuestionInput({ question, value, onChange, t }) {
  if (question.kind === 'number') {
    return (
      <TextField
        label={t('checkin.numberLabel')}
        inputMode="decimal"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ''))}
      />
    );
  }
  const options =
    question.kind === 'yesno'
      ? [
          { value: 'yes', label: t('checkin.yes') },
          { value: 'no', label: t('checkin.no') },
        ]
      : question.options.map((o) => ({ value: o, label: t(`checkin.o.${o}`) }));
  return (
    <RadioGroup
      label={t(question.i18nKey)}
      options={options}
      value={value ?? ''}
      onValueChange={onChange}
    />
  );
}

function Result({ outcome, safetyYes, t }) {
  const score = outcome.score;
  return (
    <>
      <RadialGauge
        value={score.final}
        zone={score.zone}
        title={t('checkin.resultTitle')}
        subtitle={t('checkin.resultSubtitle')}
      />
      <Card>
        <Card.Body className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <ZoneChip zone={score.zone} />
            {score.trend ? (
              <span className="text-body-sm text-muted">{t(`trend.${score.trend}`)}</span>
            ) : null}
          </div>
          {score.partial ? (
            <p className="text-body-sm text-muted">{t('checkin.partialNote')}</p>
          ) : null}
          {score.reasons.length ? (
            <ul className="list-disc ps-5 text-body text-ink">
              {score.reasons.map((r) => (
                <li key={r.code}>{t(`reason.${r.code}`)}</li>
              ))}
            </ul>
          ) : null}
        </Card.Body>
      </Card>
      {safetyYes || score.zone === 'urgent' ? (
        <Card edge="accent">
          <Card.Body className="flex flex-col gap-3">
            <p className="text-body text-ink">
              {t(safetyYes ? 'checkin.safetyFollowUp' : 'checkin.urgentFollowUp')}
            </p>
            <Helpline />
          </Card.Body>
        </Card>
      ) : null}
      <Link to="/farmer" className="font-semibold text-accent-text underline">
        {t('checkin.backHome')}
      </Link>
    </>
  );
}

export default function CheckIn() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const questions = useCheckinQuestions();
  const submit = useSubmitCheckin();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [outcome, setOutcome] = useState(null);
  const [error, setError] = useState(null);

  const skippedCount = useMemo(
    () => Object.values(answers).filter((v) => v === SKIPPED || v === '').length,
    [answers],
  );

  async function send(list) {
    setError(null);
    const payload = Object.fromEntries(
      list.map((q) => {
        const v = answers[q.id];
        if (v === undefined || v === SKIPPED || v === '') return [q.id, null];
        return [q.id, q.kind === 'number' ? Number(v) : v];
      }),
    );
    try {
      const result = await submit.mutateAsync(payload);
      setOutcome({ ...result, safetyYes: answers.safety === 'yes' });
    } catch (failure) {
      setError(errorText(t, failure));
    }
  }

  return (
    <>
      <header>
        <h1 className="font-display text-h1 text-ink">{t('checkin.title')}</h1>
        <p className="text-body text-muted">{t('checkin.subtitle')}</p>
      </header>
      <QueryBoundary query={questions}>
        {({ questions: list }) => {
          if (outcome) return <Result outcome={outcome} safetyYes={outcome.safetyYes} t={t} />;
          const reviewing = index >= list.length;
          const q = list[index];
          const set = (value) => setAnswers((a) => ({ ...a, [q.id]: value }));
          return (
            <Card>
              <Card.Body className="flex flex-col gap-4">
                <div
                  role="progressbar"
                  aria-label={t('checkin.progress')}
                  aria-valuemin={0}
                  aria-valuemax={list.length}
                  aria-valuenow={Math.min(index, list.length)}
                  className="h-2 overflow-hidden rounded-pill bg-ink/10"
                >
                  <div
                    className="h-full bg-accent transition-[width] duration-base ease-out motion-reduce:transition-none"
                    style={{ width: `${(Math.min(index, list.length) / list.length) * 100}%` }}
                  />
                </div>
                {reviewing ? (
                  <>
                    <h2 className="font-display text-h3 text-ink">{t('checkin.reviewTitle')}</h2>
                    <ul className="flex flex-col gap-2">
                      {list.map((x, i) => {
                        const v = answers[x.id];
                        const empty = v === undefined || v === SKIPPED || v === '';
                        return (
                          <li
                            key={x.id}
                            className="flex items-start justify-between gap-3 text-body-sm"
                          >
                            <span className="text-muted">
                              {t('checkin.questionN', { n: i + 1 })}
                            </span>
                            <span className="text-ink">
                              {empty
                                ? t('checkin.skipped')
                                : x.kind === 'yesno'
                                  ? t(`checkin.${v}`)
                                  : x.kind === 'number'
                                    ? v
                                    : t(`checkin.o.${v}`)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                    {skippedCount > 0 || list.some((x) => answers[x.id] === undefined) ? (
                      <p className="text-body-sm text-muted">{t('checkin.partialNote')}</p>
                    ) : null}
                    {error ? (
                      <p role="alert" className="text-body-sm font-medium text-crit-text">
                        {error}
                      </p>
                    ) : null}
                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        onClick={() => setIndex(list.length - 1)}
                        disabled={submit.isPending}
                      >
                        {t('common.back')}
                      </Button>
                      <Button
                        className="flex-1"
                        loading={submit.isPending}
                        onClick={() => send(list)}
                      >
                        {error ? t('common.retry') : t('checkin.submit')}
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-caption text-muted">
                      {t('checkin.questionOf', { n: index + 1, total: list.length })}
                    </p>
                    <h2 className="font-display text-h3 text-ink">{t(q.i18nKey)}</h2>
                    {q.kind === 'yesno' && q.id === 'safety' ? (
                      <p className="text-body-sm text-muted">{t('checkin.safetyHint')}</p>
                    ) : null}
                    <ReadAloud text={t(q.i18nKey)} />
                    <QuestionInput question={q} value={answers[q.id]} onChange={set} t={t} />
                    <div className="flex gap-2">
                      {index > 0 ? (
                        <Button variant="secondary" onClick={() => setIndex(index - 1)}>
                          {t('common.back')}
                        </Button>
                      ) : null}
                      <Button
                        variant="ghost"
                        onClick={() => {
                          set(SKIPPED);
                          setIndex(index + 1);
                        }}
                      >
                        {t('checkin.skip')}
                      </Button>
                      <Button
                        className="flex-1"
                        disabled={
                          answers[q.id] === undefined ||
                          answers[q.id] === '' ||
                          answers[q.id] === SKIPPED
                        }
                        onClick={() => setIndex(index + 1)}
                      >
                        {t('common.next')}
                      </Button>
                    </div>
                  </>
                )}
              </Card.Body>
            </Card>
          );
        }}
      </QueryBoundary>
      {outcome ? null : (
        <Button variant="ghost" onClick={() => navigate('/farmer')} className="self-start">
          {t('common.cancel')}
        </Button>
      )}
    </>
  );
}
