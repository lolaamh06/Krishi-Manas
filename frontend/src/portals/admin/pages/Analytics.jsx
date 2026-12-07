import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAdminAnalytics, useTaluks } from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import {
  Donut,
  Funnel,
  Heatmap,
  Histogram,
  HorizontalBars,
  ProgressRing,
  Radar,
  StackedArea,
} from '../../../shared/charts/index.js';
import { Card, Select } from '../../../shared/ui/index.js';
import { PageHeader, ZONE_TONE } from '../components/AdminBits.jsx';

const ALL = 'all';
const RANGES = [4, 12, 26];

export default function Analytics() {
  const { t } = useTranslation();
  const [weeks, setWeeks] = useState('12');
  const [talukId, setTaluk] = useState(ALL);
  const [radarTaluk, setRadarTaluk] = useState('');
  const taluks = useTaluks();
  const query = useAdminAnalytics({
    weeks: Number(weeks),
    talukId: talukId === ALL ? undefined : talukId,
  });
  return (
    <>
      <PageHeader title={t('admin.analytics.title')} subtitle={t('admin.analytics.subtitle')} />
      <Card className="col-span-12">
        <Card.Body className="grid gap-3 md:grid-cols-2">
          <Select
            label={t('admin.analytics.range')}
            value={weeks}
            onValueChange={setWeeks}
            options={RANGES.map((n) => ({
              value: String(n),
              label: t('admin.analytics.weeks', { count: n }),
            }))}
          />
          <Select
            label={t('admin.filters.taluk')}
            value={talukId}
            onValueChange={setTaluk}
            options={[
              { value: ALL, label: t('admin.analytics.allTaluks') },
              ...(taluks.data?.taluks ?? []).map((x) => ({ value: String(x.id), label: x.name })),
            ]}
          />
        </Card.Body>
      </Card>
      <QueryBoundary
        query={query}
        skeleton={<div className="col-span-12 h-64 animate-pulse rounded-card bg-ink/10" />}
      >
        {(a) => {
          const trendHasData = a.zoneTrend.some((w) => w.safe + w.watch + w.urgent > 0);
          const radarRow =
            a.pillarsByTaluk.find((r) => String(r.talukId) === radarTaluk) ?? a.pillarsByTaluk[0];
          const heatCols =
            a.urgentHeatmap[0]?.weeks.slice(-8).map((w) => w.weekEnding.slice(5)) ?? [];
          const heatRows = a.urgentHeatmap.filter((r) => r.weeks.some((w) => w.urgent > 0));
          return (
            <>
              <div className="col-span-12 xl:col-span-4">
                <Donut
                  title={t('admin.command.zoneTitle')}
                  subtitle={t('admin.command.zoneSubtitle')}
                  totalLabel={t('common.farmers')}
                  data={a.zoneDistribution.map((z) => ({
                    label: t(`zone.${z.zone}`),
                    value: z.count,
                    tone: ZONE_TONE[z.zone],
                  }))}
                />
              </div>
              <div className="col-span-12 xl:col-span-8">
                <StackedArea
                  title={t('admin.command.trendTitle')}
                  subtitle={t('admin.command.trendSubtitle')}
                  data={
                    trendHasData
                      ? a.zoneTrend.map((w) => ({
                          label: w.weekEnding,
                          safe: w.safe,
                          watch: w.watch,
                          urgent: w.urgent,
                        }))
                      : []
                  }
                  series={['safe', 'watch', 'urgent'].map((zone) => ({
                    key: zone,
                    label: t(`zone.${zone}`),
                    tone: ZONE_TONE[zone],
                  }))}
                />
              </div>
              <div className="col-span-12 md:col-span-6 xl:col-span-4">
                <HorizontalBars
                  title={t('admin.analytics.casesState')}
                  subtitle={t('mitra.analytics.casesSubtitle')}
                  data={a.casesByState.map((s) => ({
                    label: t(`mitra.status.${s.status}`),
                    value: s.count,
                  }))}
                />
              </div>
              <div className="col-span-12 md:col-span-6 xl:col-span-4">
                <Donut
                  title={t('admin.analytics.casesPriority')}
                  subtitle={t('admin.analytics.casesPrioritySub')}
                  totalLabel={t('admin.analytics.cases')}
                  data={
                    a.casesByPriority.some((p) => p.count)
                      ? a.casesByPriority.map((p) => ({
                          label: t(`mitra.priority.${p.priority}`),
                          value: p.count,
                          tone:
                            p.priority === 'critical'
                              ? 'crit'
                              : p.priority === 'high'
                                ? 'warn'
                                : 'info',
                        }))
                      : []
                  }
                />
              </div>
              <div className="col-span-12 md:col-span-6 xl:col-span-4">
                <HorizontalBars
                  title={t('mitra.analytics.responseTitle')}
                  subtitle={t('mitra.analytics.responseSubtitle')}
                  unit={t('mitra.analytics.minutes')}
                  data={
                    a.responseTimes.acknowledgeCount || a.responseTimes.contactCount
                      ? [
                          {
                            label: t('mitra.analytics.ackMedian'),
                            value: a.responseTimes.acknowledgeMedianMinutes ?? 0,
                          },
                          {
                            label: t('mitra.analytics.contactMedian'),
                            value: a.responseTimes.contactMedianMinutes ?? 0,
                          },
                        ]
                      : []
                  }
                />
              </div>
              <div className="col-span-12 md:col-span-6 xl:col-span-4">
                <HorizontalBars
                  title={t('admin.analytics.escalationsTitle')}
                  subtitle={t('admin.analytics.escalationsSub')}
                  unit={t('admin.analytics.cases')}
                  data={[
                    { label: t('admin.analytics.escalated'), value: a.escalations.escalatedCases },
                    { label: t('admin.analytics.reminders'), value: a.escalations.reminders },
                    { label: t('admin.analytics.stalled'), value: a.escalations.stalledCases },
                  ]}
                />
              </div>
              <div className="col-span-12 md:col-span-6 xl:col-span-4">
                <ProgressRing
                  title={t('admin.analytics.complianceTitle')}
                  subtitle={t('admin.analytics.complianceSub', {
                    onTime: a.checkinCompliance.onTime,
                    total: a.checkinCompliance.onboardedFarmers,
                  })}
                  caption={t('admin.analytics.complianceCaption')}
                  value={a.checkinCompliance.rate ?? 0}
                  tone={a.checkinCompliance.rate >= 80 ? 'ok' : 'warn'}
                />
              </div>
              <div className="col-span-12 xl:col-span-4">
                <Funnel
                  title={t('mitra.analytics.funnelTitle')}
                  subtitle={t('mitra.analytics.funnelSubtitle')}
                  stages={a.funnel.map((s) => ({
                    label: t(`mitra.analytics.funnel.${s.step}`),
                    value: s.count,
                  }))}
                />
              </div>
              <div className="col-span-12 xl:col-span-8">
                <Histogram
                  title={t('mitra.analytics.histTitle')}
                  subtitle={t('mitra.analytics.histSubtitle')}
                  data={a.scoreHistogram.map((b) => ({
                    label: `${b.from}-${b.to}`,
                    value: b.count,
                  }))}
                />
              </div>
              <div className="col-span-12 xl:col-span-6">
                <HorizontalBars
                  title={t('admin.analytics.talukTitle')}
                  subtitle={t('admin.analytics.talukSub')}
                  unit={t('common.farmers')}
                  data={a.talukBreakdown
                    .filter((r) => r.farmers)
                    .map((r) => ({ label: r.taluk, value: r.farmers }))}
                />
              </div>
              <div className="col-span-12 xl:col-span-6">
                <HorizontalBars
                  title={t('admin.analytics.loadTitle')}
                  subtitle={t('admin.analytics.loadSub')}
                  unit={t('common.farmers')}
                  data={a.mitraLoad
                    .filter((m) => m.farmers)
                    .map((m) => ({ label: m.name, value: m.farmers }))}
                />
              </div>
              <div className="col-span-12 xl:col-span-7">
                <Heatmap
                  title={t('admin.analytics.heatTitle')}
                  subtitle={t('admin.analytics.heatSub')}
                  rows={heatRows.map((r) => r.taluk)}
                  cols={heatCols}
                  values={heatRows.map((r) => r.weeks.slice(-8).map((w) => w.urgent))}
                />
              </div>
              <div className="col-span-12 xl:col-span-5">
                <Radar
                  title={t('admin.analytics.radarTitle')}
                  subtitle={radarRow ? radarRow.taluk : t('admin.analytics.radarSub')}
                  seriesLabel={t('admin.analytics.radarSeries')}
                  axes={
                    radarRow
                      ? ['F', 'P', 'M', 'W'].map((k) => ({
                          label: t(`admin.farmer.pillar.${k}`),
                          value: radarRow[k],
                        }))
                      : []
                  }
                  action={
                    a.pillarsByTaluk.length > 1 ? (
                      <Select
                        label={t('admin.filters.taluk')}
                        value={String(radarRow.talukId)}
                        onValueChange={setRadarTaluk}
                        options={a.pillarsByTaluk.map((r) => ({
                          value: String(r.talukId),
                          label: r.taluk,
                        }))}
                      />
                    ) : null
                  }
                />
              </div>
            </>
          );
        }}
      </QueryBoundary>
    </>
  );
}
