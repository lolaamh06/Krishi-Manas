import { Compass } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { EmptyState } from '../shared/ui/states.jsx';

/** Shown for any path that matches no route. */
export default function NotFound() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md items-center justify-center p-4">
      <EmptyState
        icon={Compass}
        title={t('notFound.title')}
        body={t('notFound.body')}
        action={
          <Link
            to="/"
            className="inline-flex min-h-touch items-center rounded-ctl bg-accent px-4 font-medium text-on-accent hover:bg-accent/90"
          >
            {t('notFound.home')}
          </Link>
        }
      />
    </main>
  );
}
