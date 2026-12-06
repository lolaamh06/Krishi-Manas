import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../shared/api/auth.jsx';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { useFarmerCase } from '../../../shared/api/hooks.js';
import { Thread } from '../../../shared/api/Thread.jsx';
import { EmptyState } from '../../../shared/ui/index.js';

export default function Messages() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const kase = useFarmerCase();
  return (
    <>
      <header>
        <h1 className="font-display text-h1 text-ink">{t('farmer.messages.title')}</h1>
        <p className="text-body text-muted">{t('farmer.messages.subtitle')}</p>
      </header>
      <QueryBoundary query={kase}>
        {(c) =>
          c.hasCase ? (
            <Thread caseId={c.caseId} userId={user.id} />
          ) : (
            <EmptyState
              title={t('farmer.messages.noCaseTitle')}
              body={t('farmer.messages.noCaseBody')}
            />
          )
        }
      </QueryBoundary>
    </>
  );
}
