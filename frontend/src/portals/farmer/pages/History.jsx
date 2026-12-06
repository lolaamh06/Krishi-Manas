import { useTranslation } from 'react-i18next';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { useFarmerScores } from '../../../shared/api/hooks.js';
import { AreaTrendChart, HorizontalBars, StreakStrip } from '../../../shared/charts/index.js';
import { Card, EmptyState, ZoneChip } from '../../../shared/ui/index.js';

export default function History() {
  const { t, i18n } = useTranslation();
  const query = useFarmerScores();
  const date = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' });
  return (
    <>
      <header>
        <h1 className="font-display text-h1 text-ink">{t('farmer.history.title')}</h1>
        <p className="text-body text-muted">{t('farmer.history.subtitle')}</p>
      </header>
      <QueryBoundary query={query}>
        {({ scores }) => {
          const checkins = scores.filter((s) => s.source === 'checkin');
          if (!checkins.length)
            return (
              <EmptyState
                title={t('farmer.history.emptyTitle')}
                body={t('farmer.history.emptyBody')}
              />
            );
          const chrono = [...checkins].reverse();
          const latest = checkins[0];
          return (
            <>
              <AreaTrendChart
                title={t('farmer.history.trendTitle')}
                subtitle={t('farmer.history.trendSubtitle')}
                seriesLabel={t('farmer.history.series')}
                data={chrono.map((s) => ({
                  label: date.format(new Date(s.createdAt)),
                  value: s.final,
                }))}
              />
              <StreakStrip
                title={t('farmer.history.streakTitle')}
                subtitle={t('farmer.history.streakSubtitle')}
                days={chrono
                  .slice(-12)
                  .map((s) => ({ label: date.format(new Date(s.createdAt)), status: 'done' }))}
              />
              <HorizontalBars
                title={t('farmer.history.pillarTitle')}
                subtitle={t('farmer.history.pillarSubtitle')}
                data={[
                  { label: t('pillar.F'), value: Math.round(latest.pillars.F * 100) },
                  { label: t('pillar.P'), value: Math.round(latest.pillars.P * 100) },
                  { label: t('pillar.M'), value: Math.round(latest.pillars.M * 100) },
                ]}
              />
              <Card>
                <Card.Header title={t('farmer.history.listTitle')} />
                <Card.Body>
                  <ul className="divide-y divide-line">
                    {checkins.map((s) => (
                      <li key={s.id} className="flex items-center justify-between gap-2 py-2">
                        <time dateTime={s.createdAt} className="text-body-sm text-muted">
                          {date.format(new Date(s.createdAt))}
                        </time>
                        <span className="font-mono text-ink">{s.final}</span>
                        <ZoneChip zone={s.zone} />
                      </li>
                    ))}
                  </ul>
                </Card.Body>
              </Card>
            </>
          );
        }}
      </QueryBoundary>
    </>
  );
}
