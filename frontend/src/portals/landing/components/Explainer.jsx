import { useInView } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { afterPaint } from '../../../shared/lib/afterPaint.js';
import { useMediaQuery } from '../../../shared/hooks/useMediaQuery.js';
import { useReducedMotion } from '../../../shared/motion/index.js';
import { Card } from '../../../shared/ui/Card.jsx';
import { AlertDiagram, CheckInDiagram, ScoreDiagram } from '../diagrams/StepDiagrams.jsx';

const STEPS = [
  { id: 'one', Diagram: CheckInDiagram },
  { id: 'two', Diagram: ScoreDiagram },
  { id: 'three', Diagram: AlertDiagram },
];

function Panel({ index, step, pinned, activeStep }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, margin: '0px 0px -20% 0px' });
  const active = pinned ? activeStep >= index : seen;
  const { Diagram } = step;
  return (
    <li ref={ref} className={pinned ? 'w-1/3 shrink-0 px-4 md:px-8' : 'w-full'}>
      <div className="mx-auto grid max-w-landing items-center gap-6 md:grid-cols-2 md:gap-12">
        <div>
          <p className="font-mono text-body-sm font-medium text-accent-text">
            {t('landing.explain.stepOf', { n: index + 1, total: STEPS.length })}
          </p>
          <h3 className="mt-2 font-display text-h2 text-ink">
            {t(`landing.explain.steps.${step.id}.title`)}
          </h3>
          <p className="mt-3 text-body-lg text-muted">
            {t(`landing.explain.steps.${step.id}.body`)}
          </p>
        </div>
        <Card
          as="figure"
          className="flex items-center justify-center p-4 md:p-6"
          aria-label={t(`landing.explain.steps.${step.id}.alt`)}
        >
          <Diagram active={active} />
          <figcaption className="sr-only">{t(`landing.explain.steps.${step.id}.alt`)}</figcaption>
        </Card>
      </div>
    </li>
  );
}

/**
 * Three steps. On wide screens without reduced motion the section pins and the steps slide across as the
 * reader scrolls (GSAP ScrollTrigger, loaded after first paint). Otherwise, or if GSAP fails to load,
 * the steps are stacked and static.
 */
export function Explainer() {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const roomy = useMediaQuery('(min-width: 768px) and (min-height: 640px)');
  const [failed, setFailed] = useState(false);
  const pinned = roomy && !reduced && !failed;
  const [activeStep, setActiveStep] = useState(0);
  const pin = useRef(null);
  const track = useRef(null);
  const bar = useRef(null);

  useEffect(() => {
    if (!pinned) return undefined;
    let cancelled = false;
    let context;
    const cancelPaint = afterPaint(async () => {
      try {
        const [{ gsap }, { ScrollTrigger }] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ]);
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);
        context = gsap.context(() => {
          const distance = () =>
            track.current.scrollWidth - track.current.parentElement.clientWidth;
          gsap.to(track.current, {
            x: () => -distance(),
            ease: 'none',
            scrollTrigger: {
              trigger: pin.current,
              start: 'top top+=72',
              end: 'bottom bottom',
              scrub: 0.4,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                bar.current.style.transform = `scaleX(${self.progress})`;
                setActiveStep(Math.round(self.progress * (STEPS.length - 1)));
              },
            },
          });
        }, pin.current);
      } catch {
        if (!cancelled) setFailed(true);
      }
    });
    return () => {
      cancelled = true;
      cancelPaint();
      context?.revert();
    };
  }, [pinned]);

  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-20">
      {/* Pinned mode: a tall frame reserves the scroll distance from the first render, and the content sticks
          with CSS. ScrollTrigger only scrubs the slide, so nothing in the layout moves while scrolling. */}
      <div ref={pin} className={pinned ? 'h-[calc(100vh-72px+220vw)]' : 'py-16 md:py-24'}>
        <div
          className={
            pinned
              ? 'sticky top-[72px] flex h-[calc(100vh-72px)] flex-col justify-center overflow-hidden'
              : undefined
          }
        >
          <div className="mx-auto w-full max-w-landing px-4 md:px-8">
            <header className="mb-8 max-w-3xl md:mb-12">
              <p className="text-body-sm font-semibold tracking-wide text-accent-text">
                {t('landing.explain.eyebrow')}
              </p>
              <h2 id="how-title" className="mt-2 font-display text-h1 text-ink md:text-display-lg">
                {t('landing.explain.title')}
              </h2>
              <p className="mt-4 text-body-lg text-muted">{t('landing.explain.lead')}</p>
            </header>
          </div>
          <ol
            ref={track}
            className={
              pinned
                ? 'flex w-[300%]'
                : 'mx-auto flex max-w-landing flex-col gap-12 px-4 md:px-8 md:gap-16'
            }
          >
            {STEPS.map((step, index) => (
              <Panel
                key={step.id}
                index={index}
                step={step}
                pinned={pinned}
                activeStep={activeStep}
              />
            ))}
          </ol>
          {pinned ? (
            <div className="mx-auto mt-8 w-full max-w-landing px-4 md:px-8" aria-hidden="true">
              <div className="h-1 overflow-hidden rounded-pill bg-line">
                <div ref={bar} className="h-full origin-left scale-x-0 rounded-pill bg-accent" />
              </div>
            </div>
          ) : null}
          <p className="mx-auto mt-8 w-full max-w-landing px-4 font-display text-h3 text-ink md:px-8">
            {t('landing.explain.footer')}
          </p>
        </div>
      </div>
    </section>
  );
}
