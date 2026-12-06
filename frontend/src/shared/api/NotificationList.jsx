import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button, Card, EmptyState } from '../ui/index.js';
import { QueryBoundary } from './QueryBoundary.jsx';
import { useMarkRead } from './hooks.js';

/** The notification list for any portal. `caseLink` builds a link for notifications that belong to a case. */
export function NotificationList({ query, caseLink }) {
  const { t, i18n } = useTranslation();
  const mark = useMarkRead();
  const fmt = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <QueryBoundary query={query}>
      {({ notifications, unread }) => (
        <>
          <div className="flex items-center justify-between">
            <p role="status" className="text-body-sm text-muted">
              {t('notifications.unread', { count: unread })}
            </p>
            <Button variant="ghost" size="sm" disabled={!unread} onClick={() => mark.mutate('all')}>
              {t('notifications.markAll')}
            </Button>
          </div>
          {notifications.length ? (
            <ul className="flex flex-col gap-2">
              {notifications.map((n) => (
                <li key={n.id}>
                  <Card edge={n.read_at ? undefined : 'accent'}>
                    <Card.Body className="flex flex-col gap-1 p-3 md:p-4">
                      <p className="font-medium text-ink">{n.title}</p>
                      <p className="text-body-sm text-muted">{n.body}</p>
                      <div className="flex items-center justify-between gap-2">
                        <time dateTime={n.created_at} className="text-caption text-muted">
                          {fmt.format(new Date(n.created_at))}
                        </time>
                        <span className="flex items-center gap-3">
                          {n.case_id && caseLink ? (
                            <Link
                              className="text-body-sm font-semibold text-accent-text underline"
                              to={caseLink(n.case_id)}
                            >
                              {t('notifications.open')}
                            </Link>
                          ) : null}
                          {!n.read_at ? (
                            <Button variant="ghost" size="sm" onClick={() => mark.mutate(n.id)}>
                              {t('notifications.markRead')}
                            </Button>
                          ) : null}
                        </span>
                      </div>
                    </Card.Body>
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={t('notifications.emptyTitle')} body={t('notifications.emptyBody')} />
          )}
        </>
      )}
    </QueryBoundary>
  );
}
