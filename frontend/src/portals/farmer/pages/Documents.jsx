import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../../shared/api/client.js';
import { errorText } from '../../../shared/api/errors.js';
import { useFarmerDocuments } from '../../../shared/api/hooks.js';
import { keys } from '../../../shared/api/keys.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Button, Card, EmptyState, Select } from '../../../shared/ui/index.js';

const TYPES = ['land_record', 'loan_document', 'crop_insurance', 'other'];
const MAX_BYTES = 5 * 1024 * 1024;

export default function Documents() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const query = useFarmerDocuments();
  const input = useRef(null);
  const [type, setType] = useState('other');
  const [localError, setLocalError] = useState(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.farmer.documents });
  const upload = useMutation({
    mutationFn: (file) => {
      const form = new FormData();
      form.append('type', type);
      form.append('file', file);
      return api.upload('/api/farmers/me/documents', form);
    },
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id) => api.delete(`/api/farmers/me/documents/${id}`),
    onSuccess: refresh,
  });
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' });

  function choose(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    setLocalError(null);
    if (!file) return;
    if (file.size > MAX_BYTES) return setLocalError(t('error.file_too_large'));
    upload.mutate(file);
  }

  const failure =
    localError ??
    (upload.isError
      ? errorText(t, upload.error)
      : remove.isError
        ? errorText(t, remove.error)
        : null);
  return (
    <>
      <header>
        <h1 className="font-display text-h1 text-ink">{t('farmer.documents.title')}</h1>
        <p className="text-body text-muted">{t('farmer.documents.subtitle')}</p>
      </header>
      <Card>
        <Card.Body className="flex flex-col gap-3">
          <p className="text-body-sm text-muted">{t('farmer.documents.rules')}</p>
          <Select
            label={t('farmer.documents.type')}
            value={type}
            onValueChange={setType}
            options={TYPES.map((x) => ({ value: x, label: t(`farmer.documents.types.${x}`) }))}
          />
          <input
            ref={input}
            type="file"
            accept="application/pdf,image/png,image/jpeg"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={choose}
          />
          <Button loading={upload.isPending} onClick={() => input.current?.click()}>
            {upload.isPending ? t('farmer.documents.uploading') : t('farmer.documents.choose')}
          </Button>
          {failure ? (
            <p role="alert" className="text-body-sm font-medium text-crit-text">
              {failure}
            </p>
          ) : null}
        </Card.Body>
      </Card>
      <QueryBoundary query={query}>
        {({ documents }) =>
          documents.length ? (
            <ul className="flex flex-col gap-2">
              {documents.map((d) => (
                <li key={d.id}>
                  <Card>
                    <Card.Body className="flex items-center justify-between gap-2 p-3">
                      <div className="min-w-0">
                        <a
                          href={`/api/documents/${d.id}/file`}
                          target="_blank"
                          rel="noreferrer"
                          className="block truncate font-medium text-accent-text underline"
                        >
                          {d.name}
                        </a>
                        <p className="text-caption text-muted">
                          {t(`farmer.documents.types.${d.type}`)} ·{' '}
                          {date.format(new Date(d.createdAt))}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={remove.isPending && remove.variables === d.id}
                        onClick={() => remove.mutate(d.id)}
                      >
                        {t('farmer.documents.delete')}
                      </Button>
                    </Card.Body>
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title={t('farmer.documents.emptyTitle')}
              body={t('farmer.documents.emptyBody')}
            />
          )
        }
      </QueryBoundary>
    </>
  );
}
