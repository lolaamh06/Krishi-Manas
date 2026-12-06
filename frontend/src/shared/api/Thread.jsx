import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Checkbox, EmptyState, TextArea } from '../ui/index.js';
import { api } from './client.js';
import { errorText } from './errors.js';
import { keys } from './keys.js';
import { QueryBoundary } from './QueryBoundary.jsx';

/** A case's message thread. Staff can mark a message "internal", which the farmer never receives. */
export function Thread({ caseId, staff = false, userId }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: keys.messages(caseId),
    queryFn: () => api.get(`/api/cases/${caseId}/messages`),
  });
  const [body, setBody] = useState('');
  const [internal, setInternal] = useState(false);
  const send = useMutation({
    mutationFn: () =>
      api.post(`/api/cases/${caseId}/messages`, {
        body,
        ...(staff ? { visibleToFarmer: !internal } : {}),
      }),
    onSuccess: () => {
      setBody('');
      queryClient.invalidateQueries({ queryKey: keys.messages(caseId) });
    },
  });

  return (
    <div className="flex flex-col gap-3">
      <QueryBoundary query={query}>
        {({ messages }) =>
          messages.length ? (
            <ul className="flex flex-col gap-2" aria-live="polite">
              {messages.map((m) => (
                <li
                  key={m.id}
                  className={clsx(
                    'max-w-[85%] rounded-card px-3 py-2 text-body',
                    m.senderId === userId ? 'self-end bg-accent/15' : 'self-start bg-ink/5',
                  )}
                >
                  <p className="text-caption text-muted">
                    {m.senderName}
                    {staff && !m.visibleToFarmer ? ` · ${t('thread.internalLabel')}` : ''}
                  </p>
                  <p className="text-ink">{m.body}</p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={t('thread.emptyTitle')} body={t('thread.emptyBody')} />
          )
        }
      </QueryBoundary>
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (body.trim()) send.mutate();
        }}
      >
        <TextArea
          label={t('thread.write')}
          value={body}
          maxLength={1000}
          onChange={(e) => setBody(e.target.value)}
        />
        {staff ? (
          <Checkbox
            label={t('thread.internalOnly')}
            checked={internal}
            onCheckedChange={(v) => setInternal(v === true)}
          />
        ) : null}
        {send.isError ? (
          <p role="alert" className="text-body-sm text-crit-text">
            {errorText(t, send.error)}
          </p>
        ) : null}
        <Button type="submit" loading={send.isPending} disabled={!body.trim()}>
          {send.isError ? t('common.retry') : t('thread.send')}
        </Button>
      </form>
    </div>
  );
}
