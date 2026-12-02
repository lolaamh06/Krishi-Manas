import { useTranslation } from 'react-i18next';
import {
  AreaTrendChart,
  Donut,
  Funnel,
  Heatmap,
  Histogram,
  HorizontalBars,
  Radar,
  RadialGauge,
  StackedArea,
  Sparkline,
} from '../../shared/charts/index.js';
import { CountdownRing, ProgressRing } from '../../shared/charts/rings.jsx';
import { StreakStrip } from '../../shared/charts/StreakStrip.jsx';
import { sample } from '../../shared/lib/sampleData.js';
import { useSampleLabels } from '../../shared/lib/useSampleLabels.js';
import { SampleBadge } from '../../shared/ui/index.js';
import Replay from './Replay.jsx';

export default function ChartsSection() {
  const { t } = useTranslation();
  const label = useSampleLabels();
  const badge = <SampleBadge />;
  const zoneRows = ['safe', 'watch', 'urgent'].map((zone) => ({
    label: t(`zone.${zone}`),
    value: sample.zoneTotals[zone],
    tone: { safe: 'ok', watch: 'warn', urgent: 'crit' }[zone],
  }));

  return (
    <Replay label={t('design.replayCharts')}>
      <div className="grid gap-4 md:grid-cols-2" data-testid="chart-grid">
        <RadialGauge
          value={sample.score.value}
          zone={sample.score.zone}
          title={t('design.ch.gauge')}
          subtitle={t('design.ch.sub')}
          action={badge}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <ProgressRing
            value={64}
            title={t('design.ch.progress')}
            caption={t('farmer.home.nextCaption')}
            action={badge}
          />
          <CountdownRing
            remainingSeconds={540}
            totalSeconds={900}
            title={t('design.ch.countdown')}
            caption={t('mitra.cases.countdownCaption')}
            action={badge}
          />
        </div>
        <AreaTrendChart
          data={sample.trend.map((value, index) => ({ label: label.week(index + 1), value }))}
          title={t('design.ch.area')}
          subtitle={t('design.ch.sub')}
          seriesLabel={t('farmer.history.series')}
          action={badge}
        />
        <StackedArea
          data={sample.weeks.map((week, index) => ({ label: label.week(index + 1), ...week }))}
          series={[
            { key: 'safe', label: t('zone.safe'), tone: 'ok' },
            { key: 'watch', label: t('zone.watch'), tone: 'warn' },
            { key: 'urgent', label: t('zone.urgent'), tone: 'crit' },
          ]}
          title={t('design.ch.stacked')}
          subtitle={t('design.ch.sub')}
          action={badge}
        />
        <HorizontalBars
          data={sample.byTaluk.map((value, index) => ({ label: label.taluk(index + 1), value }))}
          title={t('design.ch.bars')}
          subtitle={t('design.ch.sub')}
          unit={t('common.farmers')}
          action={badge}
        />
        <Donut
          data={zoneRows}
          title={t('design.ch.donut')}
          subtitle={t('design.ch.sub')}
          totalLabel={t('common.farmers')}
          action={badge}
        />
        <Histogram
          data={sample.histogram.map((row, index) => ({ ...row, label: label.bin(index * 15) }))}
          title={t('design.ch.histogram')}
          subtitle={t('design.ch.sub')}
          valueLabel={t('common.farmers')}
          action={badge}
        />
        <Heatmap
          rows={[1, 2, 3].map((n) => label.taluk(n))}
          cols={[1, 2, 3, 4].map((n) => label.week(n))}
          values={sample.heat}
          title={t('design.ch.heatmap')}
          subtitle={t('design.ch.sub')}
          action={badge}
        />
        <Funnel
          stages={sample.funnel.map((value, index) => ({ label: label.stage(index + 1), value }))}
          title={t('design.ch.funnel')}
          subtitle={t('design.ch.sub')}
          action={badge}
        />
        <Radar
          axes={sample.radar.map((value, index) => ({ label: label.axis(index + 1), value }))}
          title={t('design.ch.radar')}
          subtitle={t('design.ch.sub')}
          action={badge}
        />
        <StreakStrip
          days={sample.streak.map((status, index) => ({ label: label.day(index + 1), status }))}
          title={t('design.ch.streak')}
          subtitle={t('design.ch.sub')}
          action={badge}
        />
        <div className="rounded-card border border-line bg-surface p-4">
          <p className="mb-2 font-display text-h3 text-ink">{t('design.ch.spark')}</p>
          <Sparkline data={sample.tiles[0].spark} title={t('design.ch.spark')} height={48} />
        </div>
      </div>
      <h3 className="mt-8 font-display text-h3 text-ink">{t('design.ch.states')}</h3>
      <div className="mt-3 grid gap-4 md:grid-cols-3">
        <AreaTrendChart data={[]} title={t('design.ch.empty')} subtitle={t('design.ch.sub')} />
        <AreaTrendChart
          data={sample.trend.map((value) => ({ label: '', value }))}
          title={t('design.ch.loading')}
          subtitle={t('design.ch.sub')}
          loading
        />
        <RadialGauge value={0} zone="safe" title={t('design.ch.loading')} loading />
      </div>
    </Replay>
  );
}
