import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { api } from '../../../shared/api/client.js';
import { useAdminMitras, useAdminMutation } from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Badge, Button, Card, EmptyState, Table, TextArea } from '../../../shared/ui/index.js';
import { ConfirmDialog, PageHeader } from '../components/AdminBits.jsx';

function Decision({ mitra, kind }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const approve = kind === 'approve';
  const decide = useAdminMutation(() =>
    api.post(`/api/admin/mitras/${mitra.id}/${kind}`, note.trim() ? { note: note.trim() } : {}),
  );
  return (
    <>
      <Button variant={approve ? 'primary' : 'secondary'} onClick={() => setOpen(true)}>
        {t(`admin.mitras.${kind}`)}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t(`admin.mitras.${kind}Title`, { name: mitra.name })}
        description={t(`admin.mitras.${kind}Body`)}
        danger={!approve}
        mutation={decide}
        disabled={!approve && note.trim().length < 3}
        onConfirm={async () => {
          await decide.mutateAsync();
          setOpen(false);
          setNote('');
        }}
      >
        <TextArea
          label={approve ? t('admin.mitras.noteOptional') : t('admin.mitras.noteRequired')}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </ConfirmDialog>
    </>
  );
}

function Pending({ query }) {
  const { t } = useTranslation();
  return (
    <Card className="col-span-12">
      <Card.Header
        title={t('admin.mitras.pendingTitle')}
        subtitle={t('admin.mitras.pendingSubtitle')}
      />
      <Card.Body>
        <QueryBoundary query={query}>
          {({ items }) =>
            items.length ? (
              <ul className="divide-y divide-line">
                {items.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <span>
                      <span className="block font-medium text-ink">{m.name}</span>
                      <span className="block text-body-sm text-muted">{m.taluk}</span>
                    </span>
                    <span className="flex gap-2">
                      <Decision mitra={m} kind="approve" />
                      <Decision mitra={m} kind="reject" />
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title={t('admin.mitras.noPending')} />
            )
          }
        </QueryBoundary>
      </Card.Body>
    </Card>
  );
}

export default function Mitras() {
  const { t } = useTranslation();
  const approved = useAdminMitras({ approval: 'approved', limit: 200 });
  const pending = useAdminMitras({ approval: 'pending', limit: 50 });
  return (
    <>
      <PageHeader title={t('admin.mitras.title')} subtitle={t('admin.mitras.subtitle')} />
      <Pending query={pending} />
      <div className="col-span-12">
        <QueryBoundary query={approved}>
          {({ items }) =>
            items.length ? (
              <Table
                caption={t('admin.mitras.caption')}
                maxHeight={640}
                rows={items.map((m) => ({ ...m, load: m.farmers / m.capacity }))}
                columns={[
                  {
                    key: 'name',
                    header: t('admin.mitras.name'),
                    sortable: true,
                    render: (m) => (
                      <Link
                        to={`/admin/mitras/${m.id}`}
                        className="font-medium text-accent-text underline"
                      >
                        {m.name}
                      </Link>
                    ),
                  },
                  {
                    key: 'taluk',
                    header: t('admin.filters.taluk'),
                    sortable: true,
                    render: (m) => m.taluk,
                  },
                  {
                    key: 'load',
                    header: t('admin.mitras.load'),
                    sortable: true,
                    render: (m) => (
                      <span className="flex items-center gap-2">
                        <span
                          role="img"
                          aria-label={t('admin.mitras.loadLabel', {
                            farmers: m.farmers,
                            capacity: m.capacity,
                          })}
                          className="h-2 w-24 overflow-hidden rounded-pill bg-ink/10"
                        >
                          <span
                            className={`block h-full ${m.load >= 1 ? 'bg-crit' : m.load >= 0.8 ? 'bg-warn' : 'bg-ok'}`}
                            style={{ width: `${Math.min(100, Math.round(m.load * 100))}%` }}
                          />
                        </span>
                        <span className="font-mono">
                          {m.farmers}/{m.capacity}
                        </span>
                      </span>
                    ),
                  },
                  {
                    key: 'openCases',
                    header: t('admin.mitras.openCases'),
                    sortable: true,
                    render: (m) => m.openCases,
                  },
                  {
                    key: 'onDuty',
                    header: t('admin.mitras.status'),
                    render: (m) => (
                      <span className="flex gap-1">
                        <Badge tone={m.onDuty ? 'ok' : 'neutral'}>
                          {m.onDuty ? t('admin.mitras.onDuty') : t('admin.mitras.offDuty')}
                        </Badge>
                        {!m.active ? <Badge tone="warn">{t('admin.mitras.inactive')}</Badge> : null}
                      </span>
                    ),
                  },
                ]}
              />
            ) : (
              <EmptyState title={t('admin.mitras.emptyTitle')} body={t('admin.mitras.emptyBody')} />
            )
          }
        </QueryBoundary>
      </div>
    </>
  );
}
