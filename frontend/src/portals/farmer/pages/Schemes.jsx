import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api } from '../../../shared/api/client.js';
import { errorText } from '../../../shared/api/errors.js';
import { useSchemes } from '../../../shared/api/hooks.js';
import { keys } from '../../../shared/api/keys.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Badge, Button, Card, EmptyState, SampleBadge } from '../../../shared/ui/index.js';

export default function Schemes() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const mark = useMutation({
    mutationFn: ({ slug, state }) => api.put(`/api/farmers/me/schemes/${slug}`, { state }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.farmer.schemes }),
  });
  const lang = i18n.language === 'hi' ? 'hi' : 'en';
  const query = useSchemes(lang);
  return (
    <>
      <header className="flex items-start justify-between gap-2">
        <div>
          <h1 className="font-display text-h1 text-ink">{t('farmer.schemes.title')}</h1>
          <p className="text-body text-muted">{t('farmer.schemes.subtitle')}</p>
        </div>
        <SampleBadge />
      </header>
      <QueryBoundary query={query}>
        {({ schemes, sampleNotice }) =>
          schemes.length ? (
            <>
              <p className="text-body-sm text-muted">{sampleNotice}</p>
              {mark.isError ? (
                <p role="alert" className="text-body-sm text-crit-text">
                  {errorText(t, mark.error)}
                </p>
              ) : null}
              <ul className="flex flex-col gap-3">
                {schemes.map((s) => (
                  <li key={s.slug}>
                    <Card>
                      <Card.Header
                        title={s.name}
                        action={
                          <Badge tone={s.matched ? 'ok' : 'neutral'}>
                            {t(
                              s.matched ? 'farmer.schemes.eligible' : 'farmer.schemes.notEligible',
                            )}
                          </Badge>
                        }
                      />
                      <Card.Body className="flex flex-col gap-3">
                        <p className="text-body text-muted">{s.summary}</p>
                        <div className="flex flex-wrap gap-2">
                          {['interested', 'applied'].map((state) => (
                            <Button
                              key={state}
                              variant={s.state === state ? 'primary' : 'secondary'}
                              size="sm"
                              aria-pressed={s.state === state}
                              loading={
                                mark.isPending &&
                                mark.variables?.slug === s.slug &&
                                mark.variables?.state === state
                              }
                              onClick={() => mark.mutate({ slug: s.slug, state })}
                            >
                              {t(`farmer.schemes.${state}`)}
                            </Button>
                          ))}
                        </div>
                      </Card.Body>
                    </Card>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <EmptyState
              title={t('farmer.schemes.emptyTitle')}
              body={t('farmer.schemes.emptyBody')}
            />
          )
        }
      </QueryBoundary>
    </>
  );
}
