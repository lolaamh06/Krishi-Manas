import { useInView } from 'framer-motion';
import { Phone } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { CountUp, Reveal } from '../../../shared/motion/index.js';
import { Card } from '../../../shared/ui/Card.jsx';
import { buttonClasses } from '../../../shared/ui/Button.jsx';
import { Icon } from '../../../shared/ui/Icon.jsx';
import { HELPLINE, MARATHWADA_SERIES, STATS } from '../data/figures.js';
import { SeriesChart } from '../diagrams/SeriesChart.jsx';
import { Section } from './Section.jsx';

function SourceLine({ source, name, citesCommissioner }) {
  const { t, i18n } = useTranslation();
  const date = new Date(source.date).toLocaleDateString(i18n.language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return (
    <p className="mt-4 text-caption text-muted">
      <a
        href={source.url}
        className="underline underline-offset-2 hover:text-ink"
        rel="noopener noreferrer"
      >
        {t('landing.problem.source', { name, date })}
      </a>
      {citesCommissioner ? <> {t('landing.problem.cites')}</> : null}
    </p>
  );
}

/** A big number that counts up once it scrolls into view. Assistive technology reads the final value only. */
function StatNumber({ value }) {
  const { i18n } = useTranslation();
  const ref = useRef(null);
  const seen = useInView(ref, { once: true });
  const number = new Intl.NumberFormat(i18n.language);
  return (
    <p ref={ref} className="font-display text-display-lg text-ink">
      <span aria-hidden="true">
        <CountUp value={seen ? value : 0} format={(n) => number.format(Math.round(n))} />
      </span>
      <span className="sr-only">{number.format(value)}</span>
    </p>
  );
}

/** The verified figures from docs/story.md, each with its own source, plus the helpline. */
export function Problem() {
  const { t, i18n } = useTranslation();
  const number = new Intl.NumberFormat(i18n.language);
  const chartSummary = t('landing.problem.chart.summary', {
    items: MARATHWADA_SERIES.map((point) => `${point.year} ${number.format(point.value)}`).join(
      ', ',
    ),
  });

  return (
    <Section
      id="problem"
      eyebrow={t('landing.problem.eyebrow')}
      title={t('landing.problem.title')}
      lead={t('landing.problem.lead')}
    >
      <ul className="grid gap-4 md:grid-cols-3 md:gap-6">
        {STATS.map((stat, index) => (
          <li key={stat.id}>
            <Reveal index={index} className="h-full">
              <Card className="flex h-full flex-col p-4 md:p-6">
                <StatNumber value={stat.value} />
                <p className="mt-2 text-body text-ink">
                  {t(`landing.problem.${stat.id}.label`, {
                    before: number.format(stat.before ?? 0),
                  })}
                </p>
                <div className="mt-auto">
                  <SourceLine
                    source={stat.source}
                    name={t(`landing.problem.${stat.id}.source`)}
                    citesCommissioner={stat.citesCommissioner}
                  />
                </div>
              </Card>
            </Reveal>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Reveal className="lg:col-span-3">
          <Card
            as="figure"
            aria-label={t('landing.problem.chart.title')}
            className="h-full p-4 md:p-6"
          >
            <figcaption className="mb-4">
              <span className="block font-display text-h3 text-ink">
                {t('landing.problem.chart.title')}
              </span>
              <span className="block text-body-sm text-muted">
                {t('landing.problem.chart.subtitle')} ({t('landing.problem.chart.unit')})
              </span>
            </figcaption>
            <SeriesChart series={MARATHWADA_SERIES} />
            <p className="sr-only">{chartSummary}</p>
            <SourceLine
              source={STATS[0].source}
              name={t('landing.problem.chart.source')}
              citesCommissioner
            />
          </Card>
        </Reveal>
        <Reveal index={1} className="lg:col-span-2 lg:self-start">
          <Card edge="accent" className="flex flex-col gap-4 p-4 md:p-6">
            <p className="text-body-lg text-ink">{t('landing.problem.helpline')}</p>
            <a
              href={HELPLINE.href}
              className={buttonClasses({ size: 'lg', className: 'self-start' })}
            >
              <Icon icon={Phone} />
              {t('landing.problem.call')}
            </a>
          </Card>
        </Reveal>
      </div>
    </Section>
  );
}
