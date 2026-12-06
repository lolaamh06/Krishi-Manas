import { useTranslation } from 'react-i18next';
import { Lazy3D } from '../../../shared/three/Lazy3D.jsx';
import { HERO_LAYOUT } from '../../../shared/three/zones.js';
import { buttonClasses } from '../../../shared/ui/Button.jsx';

/** First screen. Text paints immediately, with no entrance animation because it is the largest contentful paint; the 3D plots load after first paint on top of their 2D fallback. */
export function Hero() {
  const { t } = useTranslation();
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden bg-[radial-gradient(60%_50%_at_75%_30%,rgb(var(--accent)/0.12),transparent)] pb-16 pt-28 md:pb-24 md:pt-36"
    >
      <div className="mx-auto grid max-w-landing items-center gap-12 px-4 md:px-8 lg:grid-cols-2">
        <div className="flex max-w-xl flex-col items-start gap-4">
          <p className="text-body-sm font-semibold tracking-wide text-accent-text">
            {t('landing.hero.eyebrow')}
          </p>
          <h1 id="hero-title" className="font-display text-display-xl text-ink">
            {t('landing.hero.title')}
          </h1>
          <p className="text-body-lg text-muted">{t('landing.hero.lead')}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <a href="#how" className={buttonClasses({ size: 'lg' })}>
              {t('landing.hero.seeHow')}
            </a>
            <a href="#score" className={buttonClasses({ size: 'lg', variant: 'secondary' })}>
              {t('landing.hero.tryScore')}
            </a>
          </div>
        </div>
        <figure className="flex flex-col items-center gap-2">
          <Lazy3D layout={HERO_LAYOUT} className="aspect-[4/3] w-full max-w-xl" />
          <figcaption className="max-w-md text-center text-caption text-muted">
            {t('landing.hero.art')}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
