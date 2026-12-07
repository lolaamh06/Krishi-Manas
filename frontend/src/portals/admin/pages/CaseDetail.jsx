import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { useAuth } from '../../../shared/api/auth.jsx';
import { api } from '../../../shared/api/client.js';
import { useAdminCase, useAdminMutation } from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Thread } from '../../../shared/api/Thread.jsx';
import {
  Badge,
  Button,
  Card,
  DeadlineRing,
  TextArea,
  Timeline,
  ZoneChip,
} from '../../../shared/ui/index.js';
import { PriorityBadge, StatusBadge } from '../../mitra/components/CaseBits.jsx';
import { ConfirmDialog, PageHeader, useDateFormat } from '../components/AdminBits.jsx';

function Actions({ kase }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const acknowledge = useAdminMutation(() =>
    api.post(`/api/admin/cases/${kase.id}/acknowledge`, {}),
  );
  const close = useAdminMutation(() =>
    api.post(`/api/admin/cases/${kase.id}/close`, { note: note.trim() }),
  );
  if (kase.status === 'resolved')
    return <p className="text-body text-muted">{t('mitra.case.closed')}</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {kase.status === 'open' ? (
        <Button loading={acknowledge.isPending} onClick={() => acknowledge.mutate()}>
          {t('admin.case.acknowledge')}
        </Button>
      ) : null}
      <Button variant="danger" onClick={() => setOpen(true)}>
        {t('admin.case.close')}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t('admin.case.closeTitle')}
        description={t('admin.case.closeBody')}
        danger
        mutation={close}
        disabled={!note.trim()}
        onConfirm={async () => {
          await close.mutateAsync();
          setOpen(false);
          setNote('');
        }}
      >
        <TextArea
          label={t('mitra.case.noteRequired')}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </ConfirmDialog>
      {acknowledge.isError ? (
        <p role="alert" className="w-full text-body-sm text-crit-text">
          {t('error.generic')}
        </p>
      ) : null}
    </div>
  );
}

export default function CaseDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { user } = useAuth();
  const date = useDateFormat();
  const query = useAdminCase(id);
  return (
    <QueryBoundary query={query}>
      {({ case: kase }) => (
        <>
          <PageHeader
            title={kase.farmerName}
            subtitle={`${kase.taluk} · ${kase.mitraName ?? t('admin.command.noMitra')}`}
            actions={
              <>
                <PriorityBadge priority={kase.priority} />
                <StatusBadge status={kase.status} />
                {kase.closedByAdmin ? (
                  <Badge tone="warn">{t('admin.case.closedByAdmin')}</Badge>
                ) : null}
              </>
            }
          />
          <Card className="col-span-12 xl:col-span-4">
            <Card.Header
              title={t('admin.case.statusTitle')}
              subtitle={t('admin.case.statusSubtitle')}
            />
            <Card.Body className="flex flex-col gap-3">
              <dl className="grid grid-cols-2 gap-2 text-body-sm">
                <dt className="text-muted">{t('admin.case.zone')}</dt>
                <dd>
                  {kase.latestZone ? (
                    <span className="inline-flex items-center gap-2">
                      <ZoneChip zone={kase.latestZone} />
                      <span className="font-mono">{kase.latestScore}</span>
                    </span>
                  ) : (
                    '-'
                  )}
                </dd>
                <dt className="text-muted">{t('admin.case.deadline')}</dt>
                <dd>
                  {(kase.status === 'open' || kase.needsReack) && kase.ackDeadline ? (
                    <DeadlineRing
                      deadline={kase.ackDeadline}
                      totalMinutes={kase.priority === 'critical' ? 10 : 15}
                    />
                  ) : (
                    '-'
                  )}
                </dd>
                <dt className="text-muted">{t('admin.case.escalation')}</dt>
                <dd>
                  {kase.escalated
                    ? t('admin.case.escalatedAt', { date: date(kase.escalatedAt) })
                    : t('admin.case.notEscalated')}
                </dd>
                <dt className="text-muted">{t('admin.case.reminders')}</dt>
                <dd className="font-mono">{kase.remindersSent}</dd>
                <dt className="text-muted">{t('admin.case.flags')}</dt>
                <dd className="flex flex-wrap gap-1">
                  {kase.stalled ? <Badge tone="warn">{t('mitra.case.stalled')}</Badge> : null}
                  {kase.needsReack ? <Badge tone="crit">{t('mitra.case.needsReack')}</Badge> : null}
                  {!kase.mitraId ? <Badge tone="crit">{t('admin.command.noMitra')}</Badge> : null}
                  {!kase.stalled && !kase.needsReack && kase.mitraId ? '-' : null}
                </dd>
              </dl>
              <Actions kase={kase} />
              <Link to={`/admin/farmers/${kase.farmerId}`} className="text-accent-text underline">
                {t('mitra.case.openFarmer')}
              </Link>
            </Card.Body>
          </Card>
          <Card className="col-span-12 xl:col-span-4">
            <Card.Header title={t('mitra.case.timeline')} />
            <Card.Body>
              <Timeline
                label={t('mitra.case.timeline')}
                items={kase.events.map((e) => ({
                  id: e.id,
                  title: t(`mitra.event.${e.kind}`, { defaultValue: e.kind }),
                  time: date(e.at),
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
          <Card className="col-span-12 xl:col-span-4">
            <Card.Header title={t('mitra.case.messages')} subtitle={t('mitra.case.messagesHint')} />
            <Card.Body>
              <Thread caseId={kase.id} staff userId={user.id} />
            </Card.Body>
          </Card>
        </>
      )}
    </QueryBoundary>
  );
}
