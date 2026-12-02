import { useTranslation } from 'react-i18next';

/** First focusable element on every layout. Jumps past the navigation to the page content. */
export default function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded-ctl focus:bg-accent focus:px-4 focus:py-2 focus:text-on-accent"
    >
      {t('common.skipToContent')}
    </a>
  );
}
