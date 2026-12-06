import { useTranslation } from 'react-i18next';
import { useMitraAnalytics } from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Funnel, Histogram, HorizontalBars, StackedArea } from '../../../shared/charts/index.js';

export default function Analytics() {
  const { t } = useTranslation();
  const query = useMitraAnalytics();
  return (
    <>
      <header>
        <h1 className="font-display text-h1 text-ink">{t('mitra.analytics.title')}</h1>
        <p className="text-body text-muted">{t('mitra.analytics.subtitle')}</p>
      </header>
      <QueryBoundary query={query}>
        {(a) => {
          const hasData = a.zoneTrend.some((w) => w.safe + w.watch + w.urgent > 0);
          return (
            <div className="grid gap-6 lg:grid-cols-2">
              <StackedArea
                title={t('mitra.dashboard.trendTitle')}
                subtitle={t('mitra.dashboard.trendSubtitle')}
                data={
                  hasData
                    ? a.zoneTrend.map((w) => ({
                        label: w.weekEnding,
                        safe: w.safe,
                        watch: w.watch,
                        urgent: w.urgent,
                      }))
                    : []
                }
                series={[
                  { key: 'safe', label: t('zone.safe'), tone: 'ok' },
                  { key: 'watch', label: t('zone.watch'), tone: 'warn' },
                  { key: 'urgent', label: t('zone.urgent'), tone: 'crit' },
                ]}
              />
              <HorizontalBars
                title={t('mitra.analytics.casesTitle')}
                subtitle={t('mitra.analytics.casesSubtitle')}
                data={a.casesByState.map((s) => ({
                  label: t(`mitra.status.${s.status}`),
                  value: s.count,
                }))}
              />
              <Funnel
                title={t('mitra.analytics.funnelTitle')}
                subtitle={t('mitra.analytics.funnelSubtitle')}
                stages={a.funnel.map((s) => ({
                  label: t(`mitra.analytics.funnel.${s.step}`),
                  value: s.count,
                }))}
              />
              <Histogram
                title={t('mitra.analytics.histTitle')}
                subtitle={t('mitra.analytics.histSubtitle')}
                data={a.scoreHistogram.map((b) => ({ label: `${b.from}-${b.to}`, value: b.count }))}
              />
              <HorizontalBars
                title={t('mitra.analytics.responseTitle')}
                subtitle={t('mitra.analytics.responseSubtitle')}
                unit={t('mitra.analytics.minutes')}
                data={[
                  {
                    label: t('mitra.analytics.ackMedian'),
                    value: a.responseTimes.acknowledgeMedianMinutes ?? 0,
                  },
                  {
                    label: t('mitra.analytics.contactMedian'),
                    value: a.responseTimes.contactMedianMinutes ?? 0,
                  },
                ]}
              />
            </div>
          );
        }}
      </QueryBoundary>
    </>
  );
}
