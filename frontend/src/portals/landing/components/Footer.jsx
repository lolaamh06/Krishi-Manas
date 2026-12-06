import { Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '../../../shared/ui/Button.jsx';
import { Icon } from '../../../shared/ui/Icon.jsx';
import { LanguageSwitch, ThemeToggle } from '../../../shared/ui/menus.jsx';
import { CREDIT } from '../credit.js';
import { HELPLINE } from '../data/figures.js';

/** Footer with the helpline, the project line and the language and theme controls. */
export function Footer() {
  const { t, i18n } = useTranslation();
  return (
    <footer className="border-t border-line bg-surface py-12">
      <div className="mx-auto grid max-w-landing gap-8 px-4 md:grid-cols-2 md:px-8">
        <div className="flex flex-col items-start gap-4">
          <p className="max-w-md text-body text-ink">{t('landing.footer.helpline')}</p>
          <a href={HELPLINE.href} className={buttonClasses({ size: 'lg' })}>
            <Icon icon={Phone} />
            {t('helpline.call')}
          </a>
        </div>
        <div className="flex flex-col gap-2 md:items-end md:text-end">
          <p className="font-display text-h3 text-ink">
            {t('brand.name')}{' '}
            <span className="text-body-sm text-muted">{t('landing.footer.pilot')}</span>
          </p>
          <p className="text-body-sm text-muted">{CREDIT[i18n.language] ?? CREDIT.en}</p>
          <p className="text-body-sm text-muted">{t('landing.footer.synthetic')}</p>
          <div className="mt-2 flex items-center">
            <LanguageSwitch />
            <ThemeToggle />
          </div>
        </div>
      </div>
    </footer>
  );
}
