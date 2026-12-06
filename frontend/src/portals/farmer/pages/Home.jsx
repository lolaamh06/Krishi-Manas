import { Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import {
  useCheckinStatus,
  useFarmerCase,
  useFarmerMitra,
  useFarmerScores,
} from '../../../shared/api/hooks.js';
import { ProgressRing, RadialGauge, Sparkline } from '../../../shared/charts/index.js';
import { useNow } from '../../../shared/hooks/useNow.js';
import { Lazy3D } from '../../../shared/three/Lazy3D.jsx';
import { buttonClasses } from '../../../shared/ui/Button.jsx';
import { Card, EmptyState, Icon, ZoneChip } from '../../../shared/ui/index.js';
import Helpline from '../components/Helpline.jsx';
import SosButton from '../components/SosButton.jsx';

const WINDOW_DAYS = 14;

function plotLayout(scores) {
  const recent = scores
    .filter((s) => s.source === 'checkin')
    .slice(0, 9)
    .reverse();
  const cells = [...recent.map((s) => s.zone), ...Array(9 - recent.length).fill('none')];
  return [cells.slice(0, 3), cells.slice(3, 6), cells.slice(6, 9)];
}

function CaseBanner({ data, t }) {
  if (!data?.hasCase || !data.open) return null;
  return (
    <Card edge="accent">
      <Card.Body className="flex flex-col gap-2">
        <h2 className="font-display text-h3 text-ink">{t(`farmer.case.${data.status}.title`)}</h2>
        <p className="text-body text-muted">{t(`farmer.case.${data.status}.body`)}</p>
        <Helpline className="self-start" />
      </Card.Body>
    </Card>
  );
}

export default function Home() {
  const { t } = useTranslation();
  const scores = useFarmerScores();
  const status = useCheckinStatus();
  const mitra = useFarmerMitra();
  const kase = useFarmerCase();
  const now = useNow();
  const mitraData = mitra.data?.mitra;

  return (
    <>
      <header>
        <h1 className="font-display text-h1 text-ink">{t('farmer.home.title')}</h1>
        <p className="text-body text-muted">{t('farmer.home.subtitle')}</p>
      </header>
      <CaseBanner data={kase.data} t={t} />
      <QueryBoundary query={scores}>
        {({ scores: list }) => {
          const latest = list[0];
          if (!latest)
            return (
              <EmptyState
                title={t('farmer.home.noScoreTitle')}
                body={t('farmer.home.noScoreBody')}
              />
            );
          const history = [...list].filter((s) => s.source === 'checkin').reverse();
          return (
            <>
              <RadialGauge
                value={latest.final}
                zone={latest.zone}
                title={t('farmer.home.scoreTitle')}
                subtitle={t('farmer.home.scoreSubtitle')}
              />
              <Card>
                <Card.Body className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <ZoneChip zone={latest.zone} />
                    {latest.trend ? (
                      <span className="text-body-sm text-muted">{t(`trend.${latest.trend}`)}</span>
                    ) : null}
                  </div>
                  {latest.partial ? (
                    <p className="text-body-sm text-muted">{t('checkin.partialNote')}</p>
                  ) : null}
                  <p className="text-body text-ink">
                    {latest.reasons.length
                      ? t('farmer.home.because', {
                          reasons: latest.reasons.map((r) => t(`reason.${r.code}`)).join(', '),
                        })
                      : t('farmer.home.noReasons')}
                  </p>
                  <Sparkline
                    data={history.map((s) => s.final)}
                    title={t('farmer.home.sparkTitle')}
                    height={48}
                  />
                </Card.Body>
              </Card>
              <Card>
                <Card.Header
                  title={t('farmer.home.plotTitle')}
                  subtitle={t('farmer.home.plotSubtitle')}
                />
                <Card.Body>
                  <Lazy3D
                    layout={plotLayout(list)}
                    className="mx-auto aspect-[4/3] w-full max-w-sm"
                  />
                  <p className="mt-2 text-caption text-muted">{t('farmer.home.plotCaption')}</p>
                </Card.Body>
              </Card>
            </>
          );
        }}
      </QueryBoundary>
      <QueryBoundary query={status}>
        {(s) => {
          const daysLeft = s.nextDueAt
            ? Math.max(0, Math.ceil((new Date(s.nextDueAt) - now) / 86_400_000))
            : 0;
          const elapsed = Math.round(
            ((WINDOW_DAYS - Math.min(WINDOW_DAYS, daysLeft)) / WINDOW_DAYS) * 100,
          );
          return s.dueNow ? (
            <Card edge="accent">
              <Card.Body className="flex flex-col gap-3">
                <h2 className="font-display text-h3 text-ink">{t('farmer.home.dueTitle')}</h2>
                <p className="text-body text-muted">{t('farmer.home.dueBody')}</p>
                <Link to="/farmer/check-in" className={buttonClasses({ size: 'lg' })}>
                  {t('farmer.home.dueCta')}
                </Link>
              </Card.Body>
            </Card>
          ) : (
            <ProgressRing
              value={elapsed}
              title={t('farmer.home.nextTitle')}
              subtitle={t('farmer.home.daysLeft', { count: daysLeft })}
              caption={t('farmer.home.nextCaptionDays')}
            />
          );
        }}
      </QueryBoundary>
      {mitraData ? (
        <Card>
          <Card.Header
            title={t('farmer.home.mitraTitle')}
            subtitle={t('farmer.home.mitraSubtitle')}
          />
          <Card.Body className="flex flex-col gap-3">
            <p className="text-body text-ink">
              {mitraData.name} <span className="text-muted">({mitraData.taluk})</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {mitraData.phone ? (
                <a href={`tel:${mitraData.phone}`} className={buttonClasses({})}>
                  <Icon icon={Phone} />
                  {t('farmer.home.callMitra')}
                </a>
              ) : null}
              {kase.data?.hasCase && kase.data.open ? (
                <Link to="/farmer/messages" className={buttonClasses({ variant: 'secondary' })}>
                  {t('farmer.home.messageMitra')}
                </Link>
              ) : null}
            </div>
          </Card.Body>
        </Card>
      ) : mitra.isSuccess ? (
        <EmptyState title={t('farmer.home.noMitraTitle')} body={t('farmer.home.noMitraBody')} />
      ) : null}
      <SosButton mitraPhone={mitraData?.phone} />
    </>
  );
}
