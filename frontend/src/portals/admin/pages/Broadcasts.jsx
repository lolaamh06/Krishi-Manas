import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../../shared/api/client.js';
import { useAdminMutation, useBroadcasts, useTaluks } from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Button, Card, EmptyState, Select, TextArea } from '../../../shared/ui/index.js';
import { ConfirmDialog, PageHeader, useDateFormat } from '../components/AdminBits.jsx';

const MAX = 300;

export default function Broadcasts() {
  const { t } = useTranslation();
  const date = useDateFormat();
  const taluks = useTaluks();
  const history = useBroadcasts();
  const [audience, setAudience] = useState('all');
  const [talukId, setTaluk] = useState('');
  const [message, setMessage] = useState('');
  const [open, setOpen] = useState(false);
  const ready = audience === 'all' || talukId;
  const body = {
    audience,
    ...(audience === 'taluk' && talukId ? { talukId: Number(talukId) } : {}),
  };
  const preview = useQuery({
    queryKey: ['admin', 'broadcast-preview', audience, talukId],
    queryFn: () => api.post('/api/admin/broadcasts/preview', body),
    enabled: Boolean(ready),
  });
  const send = useAdminMutation(() =>
    api.post('/api/admin/broadcasts', { ...body, message: message.trim() }),
  );
  return (
    <>
      <PageHeader title={t('admin.broadcasts.title')} subtitle={t('admin.broadcasts.subtitle')} />
      <Card className="col-span-12 xl:col-span-5">
        <Card.Header
          title={t('admin.broadcasts.composeTitle')}
          subtitle={t('admin.broadcasts.wording')}
        />
        <Card.Body>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              setOpen(true);
            }}
          >
            <Select
              label={t('admin.broadcasts.audience')}
              value={audience}
              onValueChange={setAudience}
              options={[
                { value: 'all', label: t('admin.broadcasts.all') },
                { value: 'taluk', label: t('admin.broadcasts.oneTaluk') },
              ]}
            />
            {audience === 'taluk' ? (
              <Select
                label={t('admin.filters.taluk')}
                value={talukId}
                onValueChange={setTaluk}
                placeholder={t('admin.broadcasts.chooseTaluk')}
                options={(taluks.data?.taluks ?? []).map((x) => ({
                  value: String(x.id),
                  label: x.name,
                }))}
              />
            ) : null}
            <TextArea
              label={t('admin.broadcasts.message')}
              hint={t('admin.broadcasts.count', { count: message.length, max: MAX })}
              maxLength={MAX}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <p role="status" aria-live="polite" className="text-body font-medium text-ink">
              {preview.isSuccess
                ? t('admin.broadcasts.recipients', { count: preview.data.recipients })
                : t('admin.broadcasts.recipientsPending')}
            </p>
            <Button type="submit" disabled={!ready || !message.trim() || !preview.isSuccess}>
              {t('admin.broadcasts.review')}
            </Button>
          </form>
          <ConfirmDialog
            open={open}
            onOpenChange={setOpen}
            title={t('admin.broadcasts.confirmTitle')}
            description={t('admin.broadcasts.confirmBody', {
              count: preview.data?.recipients ?? 0,
            })}
            confirmLabel={t('admin.broadcasts.send')}
            mutation={send}
            onConfirm={async () => {
              await send.mutateAsync();
              setOpen(false);
              setMessage('');
            }}
          >
            <blockquote className="rounded-ctl border-s-4 border-accent bg-bg p-3 text-body text-ink">
              {message}
            </blockquote>
          </ConfirmDialog>
        </Card.Body>
      </Card>
      <Card className="col-span-12 xl:col-span-7">
        <Card.Header title={t('admin.broadcasts.historyTitle')} />
        <Card.Body>
          <QueryBoundary query={history}>
            {({ broadcasts }) =>
              broadcasts.length ? (
                <ul className="divide-y divide-line">
                  {broadcasts.map((b) => (
                    <li key={b.id} className="flex flex-col gap-1 py-3">
                      <span className="flex flex-wrap justify-between gap-2 text-body-sm text-muted">
                        <span>
                          {b.taluk ?? t('admin.broadcasts.all')} ·{' '}
                          {t('admin.broadcasts.recipients', { count: b.recipients })}
                        </span>
                        <span className="font-mono text-caption">{date(b.createdAt)}</span>
                      </span>
                      <span className="text-body text-ink">{b.message}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title={t('admin.broadcasts.emptyTitle')}
                  body={t('admin.broadcasts.emptyBody')}
                />
              )
            }
          </QueryBoundary>
        </Card.Body>
      </Card>
    </>
  );
}
