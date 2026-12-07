import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { api } from '../../../shared/api/client.js';
import {
  useAdminFarmer,
  useAdminFarmerDocuments,
  useAdminMitras,
  useAdminMutation,
  useAdminWellbeing,
  useAudit,
} from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { AreaTrendChart, HorizontalBars } from '../../../shared/charts/index.js';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Select,
  TextArea,
  Timeline,
  ZoneChip,
} from '../../../shared/ui/index.js';
import { ConfirmDialog, PageHeader, useDateFormat } from '../components/AdminBits.jsx';

function randomPin() {
  const [value] = crypto.getRandomValues(new Uint32Array(1));
  return String(value % 1_000_000).padStart(6, '0');
}

function ResetPin({ farmerId }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState(randomPin);
  const [shown, setShown] = useState(null);
  const reset = useAdminMutation(() =>
    api.post(`/api/admin/farmers/${farmerId}/reset-pin`, { temporaryPin: pin }),
  );
  return (
    <>
      <Button
        variant="secondary"
        onClick={() => {
          setPin(randomPin());
          setShown(null);
          setOpen(true);
        }}
      >
        {t('admin.farmer.resetPin')}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t('admin.farmer.resetPinTitle')}
        description={shown ? t('admin.farmer.resetPinDone') : t('admin.farmer.resetPinBody')}
        confirmLabel={t('admin.farmer.resetPinConfirm')}
        mutation={reset}
        disabled={Boolean(shown)}
        onConfirm={async () => {
          await reset.mutateAsync();
          setShown(pin);
        }}
      >
        {shown ? (
          <div role="status" className="rounded-ctl border border-line-strong p-4 text-center">
            <p className="text-body-sm text-muted">{t('admin.farmer.tempPin')}</p>
            <p className="font-mono text-h1 text-ink" aria-label={shown.split('').join(' ')}>
              {shown}
            </p>
            <p className="text-body-sm text-muted">{t('admin.farmer.tempPinOnce')}</p>
          </div>
        ) : null}
      </ConfirmDialog>
    </>
  );
}

function Reassign({ farmerId, currentMitraId }) {
  const { t } = useTranslation();
  const mitras = useAdminMitras({ approval: 'approved', limit: 200 });
  const [open, setOpen] = useState(false);
  const [mitraId, setMitraId] = useState('');
  const [note, setNote] = useState('');
  const move = useAdminMutation(() =>
    api.post(`/api/admin/farmers/${farmerId}/reassign`, { mitraId: Number(mitraId), note }),
  );
  const options = (mitras.data?.items ?? [])
    .filter((m) => m.id !== currentMitraId && m.active)
    .map((m) => ({
      value: String(m.id),
      label: `${m.name} (${m.taluk}, ${m.farmers}/${m.capacity})`,
    }));
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {t('admin.farmer.reassign')}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t('admin.farmer.reassignTitle')}
        description={t('admin.farmer.reassignBody')}
        mutation={move}
        disabled={!mitraId || note.trim().length < 3}
        onConfirm={async () => {
          await move.mutateAsync();
          setOpen(false);
          setNote('');
        }}
      >
        <Select
          label={t('admin.farmer.newMitra')}
          value={mitraId}
          onValueChange={setMitraId}
          options={options}
          placeholder={t('admin.farmer.chooseMitra')}
        />
        <TextArea
          label={t('admin.farmer.reassignNote')}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </ConfirmDialog>
    </>
  );
}

export default function FarmerDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const date = useDateFormat();
  const farmer = useAdminFarmer(id);
  const wellbeing = useAdminWellbeing(id);
  const documents = useAdminFarmerDocuments(id);
  const audit = useAudit({ entity: 'user', entityId: id, limit: 20 });
  return (
    <QueryBoundary query={farmer}>
      {({ farmer: f }) => {
        const latest = f.latestScore;
        const history = [...f.scores].reverse();
        return (
          <>
            <PageHeader
              title={f.name}
              subtitle={`${f.village}, ${f.taluk} · ${f.landAcres} ${t('admin.farmer.acres')} · ${f.phone}`}
              actions={
                <>
                  <ResetPin farmerId={f.id} />
                  <Reassign farmerId={f.id} currentMitraId={f.mitraId} />
                </>
              }
            />
            <div className="col-span-12 flex flex-wrap items-center gap-2">
              {latest ? (
                <ZoneChip zone={latest.zone} />
              ) : (
                <Badge>{t('mitra.farmers.noScore')}</Badge>
              )}
              {latest ? <span className="font-mono text-h3 text-ink">{latest.final}</span> : null}
              {latest?.partial ? <Badge tone="info">{t('checkin.partialNote')}</Badge> : null}
              <span className="text-body text-muted">
                {t('admin.farmer.mitra')}:{' '}
                {f.mitraId ? (
                  <Link
                    to={`/admin/mitras/${f.mitraId}`}
                    className="font-medium text-accent-text underline"
                  >
                    {f.mitraName}
                  </Link>
                ) : (
                  t('admin.farmers.unassigned')
                )}
              </span>
            </div>
            <div className="col-span-12 xl:col-span-7">
              <AreaTrendChart
                title={t('admin.farmer.historyTitle')}
                subtitle={t('admin.farmer.historySubtitle')}
                seriesLabel={t('admin.farmer.score')}
                data={history.map((s) => ({ label: s.createdAt.slice(5, 10), value: s.final }))}
              />
            </div>
            <div className="col-span-12 xl:col-span-5">
              <HorizontalBars
                title={t('admin.farmer.pillarsTitle')}
                subtitle={t('mitra.internalLabel')}
                unit={t('admin.farmer.outOf100')}
                data={
                  latest
                    ? ['F', 'P', 'M', 'W'].map((key) => ({
                        label: t(`admin.farmer.pillar.${key}`),
                        value: Math.round(latest.pillars[key] * 100),
                      }))
                    : []
                }
              />
            </div>
            <Card edge="warn" className="col-span-12 xl:col-span-6">
              <Card.Header
                title={t('admin.farmer.reasonsTitle')}
                subtitle={t('mitra.internalLabel')}
              />
              <Card.Body className="flex flex-col gap-4">
                {latest ? (
                  <ul className="list-disc ps-5 text-body text-ink">
                    {latest.reasons.map((r) => (
                      <li key={r.code}>{t(`reason.${r.code}`, { defaultValue: r.code })}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-body text-muted">{t('admin.farmer.noScore')}</p>
                )}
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
                <QueryBoundary query={wellbeing}>
                  {({ answers }) =>
                    answers.length ? (
                      <div>
                        <h3 className="font-medium text-ink">{t('mitra.case.answersTitle')}</h3>
                        <ul className="mt-1 flex flex-col gap-1 text-body-sm">
                          {answers.map((a) => (
                            <li key={a.id} className="flex justify-between gap-3">
                              <span className="text-muted">{t(`checkin.q.${a.id}`)}</span>
                              <span className="text-ink">
                                {a.answer === 'skipped'
                                  ? t('checkin.skipped')
                                  : t(`checkin.${a.answer}`)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null
                  }
                </QueryBoundary>
              </Card.Body>
            </Card>
            <Card className="col-span-12 xl:col-span-6">
              <Card.Header title={t('admin.farmer.casesTitle')} />
              <Card.Body>
                {f.cases.length ? (
                  <ul className="divide-y divide-line">
                    {f.cases.map((c) => (
                      <li
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2"
                      >
                        <Link
                          to={`/admin/cases/${c.id}`}
                          className="font-medium text-accent-text underline"
                        >
                          {date(c.openedAt)}
                        </Link>
                        <span className="flex gap-2">
                          <Badge tone="neutral">{t(`mitra.priority.${c.priority}`)}</Badge>
                          <Badge tone={c.status === 'resolved' ? 'ok' : 'info'}>
                            {t(`mitra.status.${c.status}`)}
                          </Badge>
                          {c.closedByAdmin ? (
                            <Badge tone="warn">{t('admin.case.closedByAdmin')}</Badge>
                          ) : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState title={t('admin.farmer.noCases')} />
                )}
              </Card.Body>
            </Card>
            <Card className="col-span-12 xl:col-span-6">
              <Card.Header title={t('admin.farmer.mitraHistoryTitle')} />
              <Card.Body>
                <Timeline
                  label={t('admin.farmer.mitraHistoryTitle')}
                  items={f.mitraHistory.map((a) => ({
                    id: a.id,
                    title: a.mitraName,
                    time: `${date(a.startedAt)}${a.endedAt ? ` - ${date(a.endedAt)}` : ''}`,
                    body: [
                      t(`admin.assignReason.${a.reason}`, { defaultValue: a.reason }),
                      a.outOfTaluk ? t('admin.farmer.outOfTaluk') : null,
                    ]
                      .filter(Boolean)
                      .join(', '),
                    tone: a.endedAt ? 'neutral' : 'ok',
                  }))}
                />
              </Card.Body>
            </Card>
            <Card className="col-span-12 xl:col-span-6">
              <Card.Header title={t('admin.farmer.documentsTitle')} />
              <Card.Body>
                <QueryBoundary query={documents}>
                  {({ documents: list }) =>
                    list.length ? (
                      <ul className="divide-y divide-line">
                        {list.map((d) => (
                          <li key={d.id} className="flex items-center justify-between gap-2 py-2">
                            <a
                              href={`/api/documents/${d.id}/file`}
                              className="text-accent-text underline"
                              target="_blank"
                              rel="noreferrer"
                            >
                              {t(`farmer.documents.types.${d.type}`, { defaultValue: d.type })}:{' '}
                              {d.name}
                            </a>
                            <span className="text-caption text-muted">{date(d.createdAt)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <EmptyState title={t('admin.farmer.noDocuments')} />
                    )
                  }
                </QueryBoundary>
              </Card.Body>
            </Card>
            <Card className="col-span-12">
              <Card.Header
                title={t('admin.farmer.auditTitle')}
                subtitle={t('admin.farmer.auditSubtitle')}
              />
              <Card.Body>
                <QueryBoundary query={audit}>
                  {({ items }) =>
                    items.length ? (
                      <ul className="divide-y divide-line">
                        {items.map((a) => (
                          <li key={a.id} className="flex justify-between gap-3 py-2 text-body-sm">
                            <span className="text-ink">
                              {t(`admin.audit.action.${a.action}`, { defaultValue: a.action })}
                              <span className="text-muted">
                                {' '}
                                · {a.actorName ?? t('admin.audit.system')}
                              </span>
                            </span>
                            <span className="font-mono text-caption text-muted">{date(a.at)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <EmptyState title={t('admin.farmer.noAudit')} />
                    )
                  }
                </QueryBoundary>
              </Card.Body>
            </Card>
          </>
        );
      }}
    </QueryBoundary>
  );
}
