import { HeartHandshake, PhoneOff, Scale } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Reveal } from '../../../shared/motion/index.js';
import { Card } from '../../../shared/ui/Card.jsx';
import { Icon } from '../../../shared/ui/Icon.jsx';
import { Section } from './Section.jsx';

const ITEMS = [
  { id: 'counselling', icon: HeartHandshake },
  { id: 'crisis', icon: PhoneOff },
  { id: 'prediction', icon: Scale },
];

/** What KrishiManas does not claim to be. */
export function NotThis() {
  const { t } = useTranslation();
  return (
    <Section
      id="limits"
      eyebrow={t('landing.not.eyebrow')}
      title={t('landing.not.title')}
      className="bg-surface/50"
    >
      <ul className="grid gap-4 md:grid-cols-3 md:gap-6">
        {ITEMS.map((item, index) => (
          <li key={item.id}>
            <Reveal index={index} className="h-full">
              <Card className="h-full p-4 md:p-6">
                <Icon icon={item.icon} size={24} className="text-accent-text" />
                <h3 className="mt-3 font-display text-h3 text-ink">
                  {t(`landing.not.items.${item.id}.title`)}
                </h3>
                <p className="mt-2 text-body text-muted">
                  {t(`landing.not.items.${item.id}.body`)}
                </p>
              </Card>
            </Reveal>
          </li>
        ))}
      </ul>
      <p className="mt-8 font-display text-h2 text-ink">{t('landing.not.closing')}</p>
    </Section>
  );
}
