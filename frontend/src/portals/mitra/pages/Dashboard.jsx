import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { api } from '../../../shared/api/client.js';
import { useMitraAnalytics, useMitraCases, useMitraSelf } from '../../../shared/api/hooks.js';
import { keys } from '../../../shared/api/keys.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Donut, Sparkline, StackedArea } from '../../../shared/charts/index.js';
import { Card, DeadlineRing, EmptyState, StatTile, Switch } from '../../../shared/ui/index.js';
import { PriorityBadge } from '../components/CaseBits.jsx';

const ORDER = { critical: 0, high: 1, normal: 2 };

export default function Dashboard() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const analytics = useMitraAnalytics();
  const self = useMitraSelf();
  const cases = useMitraCases({ limit: 50 });
  const duty = useMutation({
    mutationFn: (onDuty) => api.patch('/api/mitras/me', { onDuty }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.mitra.self }),
  });
  const onDuty = self.data?.mitra?.onDuty;
  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-h1 text-ink">{t('mitra.dashboard.title')}</h1>
          <p className="text-body text-muted">{t('mitra.dashboard.subtitle')}</p>
        </div>
        {self.isSuccess ? (
          <Switch
            label={t('mitra.dashboard.onDuty')}
            checked={Boolean(onDuty)}
            disabled={duty.isPending}
            onCheckedChange={(v) => duty.mutate(v)}
          />
        ) : null}
      </header>
      <QueryBoundary query={analytics}>
        {(a) => {
          const open = a.casesByState
            .filter((s) => s.status !== 'resolved')
            .reduce((n, s) => n + s.count, 0);
          const farmers = a.zoneDistribution.reduce((n, z) => n + z.count, 0);
          const trendFarmers = a.zoneTrend.map((w) => w.safe + w.watch + w.urgent);
          return (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatTile
                  label={t('mitra.dashboard.myFarmers')}
                  value={farmers}
                  spark={
                    <Sparkline
                      data={trendFarmers}
                      title={t('mitra.dashboard.myFarmers')}
                      unit={t('common.farmers')}
                    />
                  }
                />
                <StatTile
                  label={t('mitra.dashboard.openCases')}
                  value={open}
                  spark={
                    <Sparkline
                      data={a.zoneTrend.map((w) => w.urgent)}
                      title={t('mitra.dashboard.urgentSpark')}
                      tone="crit"
                      unit={t('common.farmers')}
                    />
                  }
                />
                <StatTile
                  label={t('mitra.dashboard.overdueCheckins')}
                  value={a.checkinCompliance.overdue}
                  spark={
                    <Sparkline
                      data={a.zoneTrend.map((w) => w.watch)}
                      title={t('mitra.dashboard.watchSpark')}
                      tone="warn"
                      unit={t('common.farmers')}
                    />
                  }
                />
                <StatTile
                  label={t('mitra.dashboard.ackTime')}
                  value={
                    a.responseTimes.acknowledgeMedianMinutes == null
                      ? t('mitra.dashboard.none')
                      : t('mitra.dashboard.minutes', {
                          count: a.responseTimes.acknowledgeMedianMinutes,
                        })
                  }
                />
              </div>
              <div className="grid gap-4 lg:grid-cols-3">
                <Donut
                  title={t('mitra.dashboard.zoneTitle')}
                  subtitle={t('mitra.dashboard.zoneSubtitle')}
                  totalLabel={t('common.farmers')}
                  data={a.zoneDistribution.map((z) => ({
                    label: t(`zone.${z.zone}`),
                    value: z.count,
                    tone: z.zone === 'safe' ? 'ok' : z.zone === 'watch' ? 'warn' : 'crit',
                  }))}
                />
                <Donut
                  title={t('mitra.dashboard.complianceTitle')}
                  subtitle={t('mitra.dashboard.complianceSubtitle')}
                  totalLabel={t('common.farmers')}
                  data={
                    a.checkinCompliance.onboardedFarmers
                      ? [
                          {
                            label: t('mitra.dashboard.onTime'),
                            value: a.checkinCompliance.onTime,
                            tone: 'ok',
                          },
                          {
                            label: t('mitra.dashboard.overdue'),
                            value: a.checkinCompliance.overdue,
                            tone: 'warn',
                          },
                        ]
                      : []
                  }
                />
                <StackedArea
                  className="lg:col-span-3"
                  title={t('mitra.dashboard.trendTitle')}
                  subtitle={t('mitra.dashboard.trendSubtitle')}
                  data={
                    trendFarmers.some(Boolean)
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
              </div>
            </>
          );
        }}
      </QueryBoundary>
      <Card>
        <Card.Header
          title={t('mitra.dashboard.queueTitle')}
          subtitle={t('mitra.dashboard.queueSubtitle')}
        />
        <Card.Body>
          <QueryBoundary query={cases}>
            {({ items }) => {
              const queue = items
                .filter((c) => c.status !== 'resolved')
                .sort(
                  (a, b) =>
                    ORDER[a.priority] - ORDER[b.priority] || a.openedAt.localeCompare(b.openedAt),
                );
              return queue.length ? (
                <ul className="divide-y divide-line">
                  {queue.map((c) => (
                    <li
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <Link
                        to={`/mitra/cases/${c.id}`}
                        className="font-medium text-accent-text underline"
                      >
                        {c.farmerName}
                      </Link>
                      <span className="flex flex-wrap items-center gap-2">
                        <PriorityBadge priority={c.priority} />
                        {c.status === 'open' || c.needsReack ? (
                          <DeadlineRing
                            deadline={c.ackDeadline}
                            totalMinutes={c.priority === 'critical' ? 10 : 15}
                          />
                        ) : (
                          <span className="text-body-sm text-muted">
                            {t(`mitra.status.${c.status}`)}
                          </span>
                        )}
                        {c.escalated ? (
                          <span className="text-body-sm font-medium text-crit-text">
                            {t('mitra.case.escalated')}
                          </span>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title={t('mitra.dashboard.queueEmptyTitle')}
                  body={t('mitra.dashboard.queueEmptyBody')}
                />
              );
            }}
          </QueryBoundary>
        </Card.Body>
      </Card>
    </>
  );
}
