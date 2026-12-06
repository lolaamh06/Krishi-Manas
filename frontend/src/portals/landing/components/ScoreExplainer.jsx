import { useTranslation } from 'react-i18next';
import { Reveal } from '../../../shared/motion/index.js';
import { Card } from '../../../shared/ui/Card.jsx';
import { PILLARS } from '../data/pillars.js';
import { PillarsDiagram } from '../diagrams/PillarsDiagram.jsx';
import { Section } from './Section.jsx';

/** Honest explainer of the four parts of the DPI, its weights and zones, and its limits. */
export function ScoreExplainer() {
  const { t } = useTranslation();
  return (
    <Section
      id="explain-score"
      eyebrow={t('landing.score.eyebrow')}
      title={t('landing.score.title')}
      lead={t('landing.score.lead')}
      className="bg-surface/50"
    >
      <div className="grid gap-8 xl:grid-cols-2 xl:gap-12">
        <Reveal>
          <figure aria-label={t('landing.score.diagram')}>
            <Card className="p-4 md:p-6">
              <PillarsDiagram />
            </Card>
            <figcaption className="sr-only">{t('landing.score.diagram')}</figcaption>
          </figure>
        </Reveal>
        <div className="flex flex-col gap-4">
          <ul className="grid gap-3 sm:grid-cols-2">
            {PILLARS.map((pillar, index) => (
              <li key={pillar.id}>
                <Reveal index={index} className="h-full">
                  <Card className="h-full p-4">
                    <h3 className="font-display text-h3 text-ink">
                      {t(`landing.score.${pillar.id}.title`)}
                    </h3>
                    <p className="font-mono text-caption text-accent-text">
                      {t('landing.score.pointsMax', { n: pillar.weight })}
                    </p>
                    <p className="mt-2 text-body-sm text-muted">
                      {t(`landing.score.${pillar.id}.body`)}
                    </p>
                  </Card>
                </Reveal>
              </li>
            ))}
          </ul>
          <Reveal>
            <p className="text-body text-ink">{t('landing.score.floor')}</p>
          </Reveal>
          <Reveal>
            <Card edge="warn" className="p-4">
              <p className="font-display text-h3 text-ink">{t('landing.score.honest')}</p>
              <p className="mt-1 text-body-sm text-muted">{t('landing.score.honestBody')}</p>
            </Card>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
