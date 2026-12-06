import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { Phone } from 'lucide-react';
import { useAuth } from '../../../shared/api/auth.jsx';
import { errorText } from '../../../shared/api/errors.js';
import {
  useCaseAction,
  useMitraCase,
  useMitraFarmer,
  useWellbeing,
} from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Thread } from '../../../shared/api/Thread.jsx';
import { buttonClasses } from '../../../shared/ui/Button.jsx';
import {
  Badge,
  Button,
  Card,
  Icon,
  TextArea,
  Timeline,
  ZoneChip,
} from '../../../shared/ui/index.js';
import { AckCountdown, PriorityBadge, StatusBadge } from '../components/CaseBits.jsx';

const ORDER = ['open', 'acknowledged', 'contacted', 'visited', 'resolved'];
const ACTION = {
  acknowledged: 'acknowledge',
  contacted: 'contacted',
  visited: 'visited',
  resolved: 'resolve',
};

function Actions({ kase, t }) {
  const act = useCaseAction(kase.id);
  const [target, setTarget] = useState(null);
  const [note, setNote] = useState('');
  const index = ORDER.indexOf(kase.status);
  const next = ORDER.slice(index + 1);
  if (!next.length) return <p className="text-body text-muted">{t('mitra.case.closed')}</p>;
  const skipping = target && ORDER.indexOf(target) - index > 1;
  const needsNote = target && (skipping || target === 'visited' || target === 'resolved');

  async function run() {
    await act.mutateAsync({ action: ACTION[target], note: note.trim() || undefined });
    setTarget(null);
    setNote('');
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {next.map((state, i) => (
          <Button
            key={state}
            variant={i === 0 ? 'primary' : 'secondary'}
            aria-pressed={target === state}
            onClick={() => setTarget(state)}
          >
            {t(`mitra.case.action.${state}`)}
          </Button>
        ))}
      </div>
      {target ? (
        <div className="flex flex-col gap-2">
          {skipping ? (
            <p role="status" className="text-body-sm text-warn-text">
              {t('mitra.case.skipNote')}
            </p>
          ) : null}
          <TextArea
            label={needsNote ? t('mitra.case.noteRequired') : t('mitra.case.noteOptional')}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          {act.isError ? (
            <p role="alert" className="text-body-sm font-medium text-crit-text">
              {errorText(t, act.error)}
            </p>
          ) : null}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setTarget(null)}>
              {t('common.cancel')}
            </Button>
            <Button loading={act.isPending} disabled={needsNote && !note.trim()} onClick={run}>
              {t('common.confirm')}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Internal({ farmerId, t }) {
  const farmer = useMitraFarmer(farmerId);
  const wellbeing = useWellbeing(farmerId);
  return (
    <Card edge="warn">
      <Card.Header title={t('mitra.case.internalTitle')} subtitle={t('mitra.internalLabel')} />
      <Card.Body className="flex flex-col gap-4">
        <QueryBoundary query={farmer}>
          {({ farmer: f }) => (
            <>
              {f.latestScore ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <ZoneChip zone={f.latestScore.zone} />
                    <span className="font-mono text-ink">{f.latestScore.final}</span>
                  </div>
                  {f.latestScore.partial ? (
                    <p className="text-body-sm text-muted">{t('checkin.partialNote')}</p>
                  ) : null}
                  <ul className="list-disc ps-5 text-body text-ink">
                    {f.latestScore.reasons.map((r) => (
                      <li key={r.code}>{t(`reason.${r.code}`, { defaultValue: r.code })}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {f.discrepancies.length ? (
                <div>
                  <h3 className="font-medium text-ink">{t('mitra.case.discrepancies')}</h3>
                  <ul className="mt-1 flex flex-col gap-1 text-body-sm text-muted">
                    {f.discrepancies.map((d) => (
                      <li key={d.id}>
                        {t('mitra.case.discrepancyLine', {
                          field: t(`checkin.q.${d.field}`, { defaultValue: d.field }),
                          farmer: String(d.farmerValue),
                          verified: String(d.verifiedValue),
                        })}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          )}
        </QueryBoundary>
        <QueryBoundary query={wellbeing}>
          {({ answers }) => (
            <div>
              <h3 className="font-medium text-ink">{t('mitra.case.answersTitle')}</h3>
              {answers.length ? (
                <ul className="mt-1 flex flex-col gap-1 text-body-sm">
                  {answers.map((a) => (
                    <li key={a.id} className="flex justify-between gap-3">
                      <span className="text-muted">{t(`checkin.q.${a.id}`)}</span>
                      <span className="text-ink">
                        {a.answer === 'skipped' ? t('checkin.skipped') : t(`checkin.${a.answer}`)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-body-sm text-muted">{t('mitra.case.noAnswers')}</p>
              )}
            </div>
          )}
        </QueryBoundary>
      </Card.Body>
    </Card>
  );
}

export default function CaseDetail() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const { user } = useAuth();
  const query = useMitraCase(id);
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <QueryBoundary query={query}>
      {({ case: kase }) => (
        <>
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Link to="/mitra/cases" className="text-body-sm text-accent-text underline">
                {t('mitra.case.back')}
              </Link>
              <h1 className="font-display text-h1 text-ink">{kase.farmerName}</h1>
              <p className="text-body text-muted">{kase.taluk}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PriorityBadge priority={kase.priority} />
              <StatusBadge status={kase.status} />
              {kase.status === 'open' || kase.needsReack ? (
                <AckCountdown deadline={kase.ackDeadline} />
              ) : null}
              {kase.escalated ? <Badge tone="crit">{t('mitra.case.escalated')}</Badge> : null}
              {kase.stalled ? <Badge tone="warn">{t('mitra.case.stalled')}</Badge> : null}
              {kase.needsReack ? <Badge tone="crit">{t('mitra.case.needsReack')}</Badge> : null}
            </div>
          </header>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-6">
              <Card>
                <Card.Header
                  title={t('mitra.case.actionsTitle')}
                  subtitle={t('mitra.case.actionsSubtitle')}
                />
                <Card.Body className="flex flex-col gap-4">
                  <Actions kase={kase} t={t} />
                  <Link
                    to={`/mitra/farmers/${kase.farmerId}`}
                    className={buttonClasses({ variant: 'secondary' })}
                  >
                    {t('mitra.case.openFarmer')}
                  </Link>
                  <FarmerCall farmerId={kase.farmerId} t={t} />
                </Card.Body>
              </Card>
              <Card>
                <Card.Header title={t('mitra.case.timeline')} />
                <Card.Body>
                  <Timeline
                    label={t('mitra.case.timeline')}
                    items={kase.events.map((e) => ({
                      id: e.id,
                      title: t(`mitra.event.${e.kind}`, { defaultValue: e.kind }),
                      time: date.format(new Date(e.at)),
                      body: [e.actorName, e.note].filter(Boolean).join(': '),
                      tone:
                        e.kind === 'resolved'
                          ? 'ok'
                          : e.kind.includes('escalat') || e.kind === 'stalled'
                            ? 'crit'
                            : 'neutral',
                    }))}
                  />
                </Card.Body>
              </Card>
            </div>
            <div className="flex flex-col gap-6">
              <Internal farmerId={kase.farmerId} t={t} />
              <Card>
                <Card.Header
                  title={t('mitra.case.messages')}
                  subtitle={t('mitra.case.messagesHint')}
                />
                <Card.Body>
                  <Thread caseId={kase.id} staff userId={user.id} />
                </Card.Body>
              </Card>
            </div>
          </div>
        </>
      )}
    </QueryBoundary>
  );
}

function FarmerCall({ farmerId, t }) {
  const farmer = useMitraFarmer(farmerId);
  const phone = farmer.data?.farmer?.phone;
  if (!phone) return null;
  return (
    <a href={`tel:${phone}`} className={buttonClasses({})}>
      <Icon icon={Phone} />
      {t('mitra.case.callFarmer')}
    </a>
  );
}
