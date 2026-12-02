import { useTranslation } from 'react-i18next';
import { Donut, Funnel, Radar, Sparkline, StackedArea } from '../../../shared/charts/index.js';
import { sample } from '../../../shared/lib/sampleData.js';
import { useSampleLabels } from '../../../shared/lib/useSampleLabels.js';
import { SampleBadge, StatTile } from '../../../shared/ui/index.js';

const TILES = ['farmers', 'urgent', 'open', 'overdue'];
const DELTAS = [
  { direction: 'up', key: 'up' },
  { direction: 'down', key: 'down' },
  { direction: 'flat', key: 'flat' },
  { direction: 'up', key: 'up' },
];

export default function Command() {
  const { t } = useTranslation();
  const label = useSampleLabels();
  const tiles = [...sample.tiles, sample.tiles[0]].slice(0, 4);

  return (
    <>
      <header className="col-span-12 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-h1 text-ink">{t('admin.command.title')}</h1>
        <SampleBadge />
      </header>
      {tiles.map((tile, index) => (
        <div key={TILES[index]} className="col-span-6 lg:col-span-3">
          <StatTile
            label={t(`admin.command.tile.${TILES[index]}`)}
            value={tile.value}
            delta={{
              direction: DELTAS[index].direction,
              text: t(`admin.command.delta.${DELTAS[index].key}`),
            }}
            spark={<Sparkline data={tile.spark} title={t(`admin.command.tile.${TILES[index]}`)} />}
          />
        </div>
      ))}
      <div className="col-span-12 lg:col-span-8">
        <StackedArea
          data={sample.weeks.map((week, index) => ({ label: label.week(index + 1), ...week }))}
          series={[
            { key: 'safe', label: t('zone.safe'), tone: 'ok' },
            { key: 'watch', label: t('zone.watch'), tone: 'warn' },
            { key: 'urgent', label: t('zone.urgent'), tone: 'crit' },
          ]}
          title={t('admin.command.zonesTitle')}
          subtitle={t('admin.command.zonesSubtitle')}
          action={<SampleBadge />}
        />
      </div>
      <div className="col-span-12 lg:col-span-4">
        <Donut
          data={['safe', 'watch', 'urgent'].map((zone) => ({
            label: t(`zone.${zone}`),
            value: sample.zoneTotals[zone],
            tone: { safe: 'ok', watch: 'warn', urgent: 'crit' }[zone],
          }))}
          title={t('admin.command.shareTitle')}
          subtitle={t('admin.command.shareSubtitle')}
          totalLabel={t('common.farmers')}
          action={<SampleBadge />}
        />
      </div>
      <div className="col-span-12 lg:col-span-6">
        <Funnel
          stages={sample.funnel.map((value, index) => ({ label: label.stage(index + 1), value }))}
          title={t('admin.command.funnelTitle')}
          subtitle={t('admin.command.funnelSubtitle')}
          action={<SampleBadge />}
        />
      </div>
      <div className="col-span-12 lg:col-span-6">
        <Radar
          axes={sample.radar.map((value, index) => ({ label: label.axis(index + 1), value }))}
          title={t('admin.command.radarTitle')}
          subtitle={t('admin.command.radarSubtitle')}
          action={<SampleBadge />}
        />
      </div>
    </>
  );
}
