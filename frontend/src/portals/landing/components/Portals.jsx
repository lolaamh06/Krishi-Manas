import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Reveal } from '../../../shared/motion/index.js';
import { buttonClasses } from '../../../shared/ui/Button.jsx';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { Card } from '../../../shared/ui/Card.jsx';
import { Tooltip } from '../../../shared/ui/Tooltip.jsx';
import { AdminPreview, FarmerPreview, MitraPreview } from '../diagrams/PortalPreviews.jsx';
import { Section } from './Section.jsx';

const PORTALS = [
  { id: 'farmer', Preview: FarmerPreview, to: '/farmer/login' },
  { id: 'mitra', Preview: MitraPreview, to: '/mitra/login' },
  { id: 'admin', Preview: AdminPreview },
];

/** Three role cards with illustrations. Farmer and Mitra open their sign-in pages. The Admin portal is not open yet, so its button is disabled with a tooltip. */
export function Portals() {
  const { t } = useTranslation();
  return (
    <Section
      id="portals"
      eyebrow={t('landing.portals.eyebrow')}
      title={t('landing.portals.title')}
      lead={t('landing.portals.lead')}
      className="bg-surface/50"
    >
      <ul className="grid gap-4 md:gap-6 lg:grid-cols-3">
        {PORTALS.map(({ id, Preview, to }, index) => {
          const role = t(`landing.portals.${id}.title`);
          return (
            <li key={id}>
              <Reveal index={index} className="h-full">
                <Card as="article" className="flex h-full flex-col gap-4 p-4 md:p-6">
                  <figure
                    className="relative flex items-center justify-center rounded-ctl bg-bg px-4 pb-4 pt-10"
                    aria-label={t(`landing.portals.${id}.alt`)}
                  >
                    <Badge tone="sample" className="absolute end-2 top-2">
                      {t('landing.portals.illustration')}
                    </Badge>
                    <Preview />
                    <figcaption className="sr-only">{t(`landing.portals.${id}.alt`)}</figcaption>
                  </figure>
                  <h3 className="font-display text-h2 text-ink">{role}</h3>
                  <p className="text-body text-muted">{t(`landing.portals.${id}.body`)}</p>
                  <div className="mt-auto">
                    {to ? (
                      <Link to={to} className={buttonClasses({ className: 'w-full' })}>
                        {t('landing.portals.open', { role })}
                      </Link>
                    ) : (
                      <>
                        <Tooltip content={t('landing.portals.soon')}>
                          <button
                            type="button"
                            aria-disabled="true"
                            className={buttonClasses({
                              variant: 'secondary',
                              className: 'w-full cursor-not-allowed opacity-70',
                            })}
                          >
                            {t('landing.portals.open', { role })}
                          </button>
                        </Tooltip>
                        <p className="mt-2 text-caption text-muted">{t('landing.portals.soon')}</p>
                      </>
                    )}
                  </div>
                </Card>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
