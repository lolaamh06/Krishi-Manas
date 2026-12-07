import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { api } from '../../../shared/api/client.js';
import { useAdminMitras, useAdminMutation, useReassignments } from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Badge, Button, Card, EmptyState, Select, TextArea } from '../../../shared/ui/index.js';
import { ConfirmDialog, PageHeader, useDateFormat } from '../components/AdminBits.jsx';

function Decide({ request, kind }) {
  const { t } = useTranslation();
  const approve = kind === 'approve';
  const mitras = useAdminMitras({ approval: 'approved', limit: 200 });
  const [open, setOpen] = useState(false);
  const [mitraId, setMitraId] = useState('auto');
  const [note, setNote] = useState('');
  const decide = useAdminMutation(() =>
    api.post(
      `/api/admin/reassignments/${request.id}/${kind}`,
      approve
        ? {
            ...(mitraId !== 'auto' ? { mitraId: Number(mitraId) } : {}),
            ...(note.trim() ? { note: note.trim() } : {}),
          }
        : { note: note.trim() },
    ),
  );
  const candidates = (mitras.data?.items ?? []).filter(
    (m) => m.active && m.onDuty && m.name !== request.currentMitra,
  );
  const chosen = mitraId === 'auto' ? null : candidates.find((m) => String(m.id) === mitraId);
  const current = (mitras.data?.items ?? []).find((m) => m.name === request.currentMitra);
  return (
    <>
      <Button variant={approve ? 'primary' : 'secondary'} onClick={() => setOpen(true)}>
        {t(`admin.reassign.${kind}`)}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t(`admin.reassign.${kind}Title`, { name: request.farmerName })}
        description={t(`admin.reassign.${kind}Body`)}
        danger={!approve}
        mutation={decide}
        disabled={!approve && note.trim().length < 3}
        onConfirm={async () => {
          await decide.mutateAsync();
          setOpen(false);
        }}
      >
        {approve ? (
          <>
            <Select
              label={t('admin.reassign.newMitra')}
              value={mitraId}
              onValueChange={setMitraId}
              options={[
                { value: 'auto', label: t('admin.reassign.auto') },
                ...candidates.map((m) => ({
                  value: String(m.id),
                  label: `${m.name} (${m.taluk})`,
                })),
              ]}
            />
            <div className="rounded-ctl border border-line p-3" aria-live="polite">
              <p className="text-body-sm font-medium text-ink">{t('admin.reassign.effect')}</p>
              <p className="text-body-sm text-muted">
                {current
                  ? t('admin.reassign.before', {
                      name: current.name,
                      farmers: current.farmers,
                      after: Math.max(0, current.farmers - 1),
                    })
                  : t('admin.reassign.noCurrent')}
              </p>
              <p className="text-body-sm text-muted">
                {chosen
                  ? t('admin.reassign.after', {
                      name: chosen.name,
                      farmers: chosen.farmers,
                      after: chosen.farmers + 1,
                      capacity: chosen.capacity,
                    })
                  : t('admin.reassign.afterAuto')}
              </p>
            </div>
          </>
        ) : null}
        <TextArea
          label={approve ? t('admin.mitras.noteOptional') : t('admin.mitras.noteRequired')}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </ConfirmDialog>
    </>
  );
}

export default function Reassignments() {
  const { t } = useTranslation();
  const date = useDateFormat();
  const pending = useReassignments('pending');
  const decided = useReassignments();
  return (
    <>
      <PageHeader title={t('admin.reassign.title')} subtitle={t('admin.reassign.subtitle')} />
      <Card className="col-span-12 xl:col-span-7">
        <Card.Header title={t('admin.reassign.pendingTitle')} />
        <Card.Body>
          <QueryBoundary query={pending}>
            {({ requests }) =>
              requests.length ? (
                <ul className="divide-y divide-line">
                  {requests.map((r) => (
                    <li key={r.id} className="flex flex-col gap-2 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          to={`/admin/farmers/${r.farmerId}`}
                          className="font-medium text-accent-text underline"
                        >
                          {r.farmerName}
                        </Link>
                        <span className="font-mono text-caption text-muted">
                          {date(r.createdAt)}
                        </span>
                      </div>
                      <p className="text-body-sm text-muted">
                        {t('admin.reassign.currentMitra', {
                          name: r.currentMitra ?? t('admin.farmers.unassigned'),
                        })}
                      </p>
                      <p className="text-body text-ink">{r.reason}</p>
                      <div className="flex gap-2">
                        <Decide request={r} kind="approve" />
                        <Decide request={r} kind="reject" />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title={t('admin.reassign.noneTitle')}
                  body={t('admin.reassign.noneBody')}
                />
              )
            }
          </QueryBoundary>
        </Card.Body>
      </Card>
      <Card className="col-span-12 xl:col-span-5">
        <Card.Header title={t('admin.reassign.historyTitle')} />
        <Card.Body>
          <QueryBoundary query={decided}>
            {({ requests }) => {
              const done = requests.filter((r) => r.status !== 'pending').slice(0, 15);
              return done.length ? (
                <ul className="divide-y divide-line">
                  {done.map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between gap-2 py-2 text-body-sm"
                    >
                      <span className="text-ink">{r.farmerName}</span>
                      <Badge tone={r.status === 'approved' ? 'ok' : 'neutral'}>
                        {t(`admin.reassign.status.${r.status}`)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title={t('admin.reassign.noHistory')} />
              );
            }}
          </QueryBoundary>
        </Card.Body>
      </Card>
    </>
  );
}
