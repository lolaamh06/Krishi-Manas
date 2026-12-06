import { MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Reveal } from '../../../shared/motion/index.js';
import { Icon } from '../../../shared/ui/Icon.jsx';
import { TALUKAS } from '../data/figures.js';
import { Section } from './Section.jsx';

/** The 11 talukas of Beed district as tiles. A list, not a map: no boundaries or coordinates are drawn. */
export function Pilot() {
  const { t } = useTranslation();
  return (
    <Section
      id="pilot"
      eyebrow={t('landing.pilot.eyebrow')}
      title={t('landing.pilot.title')}
      lead={t('landing.pilot.lead')}
    >
      <ul
        aria-label={t('landing.pilot.list')}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
      >
        {TALUKAS.map((taluka, index) => (
          <li key={taluka}>
            <Reveal index={index} className="h-full">
              <div className="flex min-h-touch items-center gap-2 rounded-card border border-line bg-surface px-4 py-3 shadow-card">
                <Icon icon={MapPin} className="shrink-0 text-accent-text" />
                <span className="text-body text-ink">{t(`landing.pilot.talukas.${taluka}`)}</span>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-body-sm text-muted">{t('landing.pilot.note')}</p>
      <p className="mt-1 text-caption text-muted">{t('landing.pilot.source')}</p>
    </Section>
  );
}
