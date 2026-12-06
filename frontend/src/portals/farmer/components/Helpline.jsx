import { Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '../../../shared/ui/Button.jsx';
import { Icon } from '../../../shared/ui/Icon.jsx';

/** The helpline number as a calling link. The number is a TODO to verify before launch (docs/decisions.md). */
export default function Helpline({ className }) {
  const { t } = useTranslation();
  return (
    <a href="tel:14416" className={buttonClasses({ variant: 'secondary', className })}>
      <Icon icon={Phone} />
      {t('helpline.call')}
    </a>
  );
}
