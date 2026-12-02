import { Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icon } from '../../shared/ui/Icon.jsx';

/** Product mark. Links to the landing page. */
export default function Brand({ className }) {
  const { t } = useTranslation();
  return (
    <Link
      to="/"
      className={`inline-flex min-h-touch items-center gap-2 rounded-ctl font-display text-h3 text-ink ${className ?? ''}`}
    >
      <Icon icon={Sprout} className="text-accent-text" />
      {t('brand.name')}
    </Link>
  );
}
